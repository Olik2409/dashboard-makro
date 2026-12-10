import {
  REQUIRED_COLUMNS,
  type DataRecord,
  type DatasetGranularity,
  type ImportResult,
  type ImportSourceMeta,
  type ImportWarning,
  type RequiredColumn,
} from '../types/data';
import { isRawExcelCell, parseDateCell, type RawCellValue, type RawTableRow } from './dateParser';
import { parseValueCell } from './valueParser';

const HEADER_ALIASES: Record<string, RequiredColumn> = {
  data: 'data',
  wskaznik: 'wskaznik',
  wskaźnik: 'wskaznik',
  wartosc: 'wartosc',
  wartość: 'wartosc',
  jednostka: 'jednostka',
};

function cellToTrimmedText(cell: RawCellValue): string {
  const unwrapped = isRawExcelCell(cell) ? cell.formatted ?? cell.value : cell;
  if (unwrapped === null || unwrapped === undefined) {
    return '';
  }
  return String(unwrapped).replace(/^\uFEFF/, '').replace(/[\u00A0\u202F]/g, ' ').trim();
}

function normalizeHeaderName(raw: string): RequiredColumn | null {
  const key = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  return HEADER_ALIASES[key] ?? null;
}

function formatMissingColumnsError(
  source: ImportSourceMeta,
  missingColumns: RequiredColumn[],
  detectedColumns: string[],
): ImportResult {
  const isSingle = missingColumns.length === 1;
  const title = isSingle
    ? `Brak wymaganej kolumny: ${missingColumns[0]}`
    : `Brak wymaganych kolumn: ${missingColumns.join(', ')}`;

  const sheetHint = source.sheetName ? ` (pierwszy arkusz: „${source.sheetName}”)` : '';
  const detectedHint =
    detectedColumns.length > 0
      ? `W pliku „${source.fileName}”${sheetHint} nie znaleziono wszystkich wymaganych nagłówków.`
      : `W pierwszym wierszu pliku „${source.fileName}”${sheetHint} nie udało się rozpoznać nagłówków kolumn.`;

  return {
    ok: false,
    error: {
      code: 'MISSING_COLUMNS',
      title,
      message: `${detectedHint} Upewnij się, że pierwszy wiersz zawiera kolumny: data, wskaznik, wartosc oraz jednostka.`,
      fileName: source.fileName,
      sheetName: source.sheetName,
      missingColumns,
      detectedColumns,
    },
  };
}

function resolveGranularity(records: DataRecord[]): DatasetGranularity {
  let hasYear = false;
  let hasMonth = false;
  for (const record of records) {
    if (record.date.granularity === 'year') {
      hasYear = true;
    } else {
      hasMonth = true;
    }
    if (hasYear && hasMonth) {
      return 'mixed';
    }
  }
  return hasMonth ? 'month' : 'year';
}

export function normalizeTabularRows(
  rows: RawTableRow[],
  source: ImportSourceMeta,
): ImportResult {
  if (rows.length === 0) {
    const target = source.sheetName
      ? `Pierwszy arkusz („${source.sheetName}”) w pliku „${source.fileName}” jest pusty.`
      : `Plik „${source.fileName}” jest pusty.`;
    return {
      ok: false,
      error: {
        code: 'EMPTY_FILE',
        title: 'Plik nie zawiera danych',
        message: `${target} Wybierz plik z nagłówkami: data, wskaznik, wartosc i jednostka.`,
        fileName: source.fileName,
        sheetName: source.sheetName,
      },
    };
  }

  const headerRow = rows[0];
  const detectedColumns: string[] = [];
  const columnIndex: Partial<Record<RequiredColumn, number>> = {};
  let areaIdx: number | undefined;

  headerRow.cells.forEach((cell, index) => {
    const label = cellToTrimmedText(cell);
    if (label !== '') {
      detectedColumns.push(label);
    }
    const canonical = normalizeHeaderName(label);
    if (canonical && columnIndex[canonical] === undefined) {
      columnIndex[canonical] = index;
    } else if (label.trim().toLowerCase() === 'obszar' && areaIdx === undefined) {
      areaIdx = index;
    }
  });

  const missingColumns = REQUIRED_COLUMNS.filter((col) => columnIndex[col] === undefined);
  if (missingColumns.length > 0) {
    return formatMissingColumnsError(source, missingColumns, detectedColumns);
  }

  const dataIdx = columnIndex.data as number;
  const indicatorIdx = columnIndex.wskaznik as number;
  const valueIdx = columnIndex.wartosc as number;
  const unitIdx = columnIndex.jednostka as number;

  const dataRows = rows.slice(1);
  if (dataRows.length === 0) {
    return {
      ok: false,
      error: {
        code: 'NO_DATA_ROWS',
        title: 'Brak wierszy z danymi',
        message: `Plik „${source.fileName}” zawiera wyłącznie wiersz nagłówków. Dodaj co najmniej jeden wiersz z pomiarami.`,
        fileName: source.fileName,
        sheetName: source.sheetName,
      },
    };
  }

  const records: DataRecord[] = [];
  const warnings: ImportWarning[] = [];
  const indicatorOrder: string[] = [];
  const seenIndicators = new Set<string>();
  const areaOrder: string[] = [];
  const seenAreas = new Set<string>();
  const yearSet = new Set<number>();
  let missingValueCount = 0;

  for (const row of dataRows) {
    const dateCell = row.cells[dataIdx];
    const indicatorCell = row.cells[indicatorIdx];
    const valueCell = row.cells[valueIdx];
    const unitCell = row.cells[unitIdx];
    const areaCell = areaIdx !== undefined ? row.cells[areaIdx] : undefined;

    const indicator = cellToTrimmedText(indicatorCell);
    const unit = cellToTrimmedText(unitCell);
    const area = areaIdx !== undefined ? cellToTrimmedText(areaCell) : '';
    const parsedDate = parseDateCell(dateCell);
    const parsedValue = parseValueCell(valueCell);

    const completelyBlank =
      parsedDate.rawText === '' &&
      indicator === '' &&
      parsedValue.rawText === '' &&
      unit === '';

    if (completelyBlank) {
      continue;
    }

    if (!parsedDate.parsed) {
      const shown = parsedDate.rawText || '(puste)';
      warnings.push({
        rowNumber: row.rowNumber,
        message: `Pominięto wiersz — nierozpoznana data „${shown}”. Oczekiwany format to rok (np. 2023) lub rok i miesiąc (np. 2004-01).`,
      });
      continue;
    }

    if (indicator === '') {
      warnings.push({
        rowNumber: row.rowNumber,
        message: `Pominięto wiersz — pusta nazwa w kolumnie wskaznik dla daty ${parsedDate.parsed.label}.`,
      });
      continue;
    }

    if (parsedValue.invalid) {
      warnings.push({
        rowNumber: row.rowNumber,
        message: `Nieprawidłowa liczba „${parsedValue.rawText}” dla wskaźnika „${indicator}” (${parsedDate.parsed.label}) — potraktowano jako brak danych.`,
      });
    }

    if (parsedValue.value === null) {
      missingValueCount += 1;
    }

    if (!seenIndicators.has(indicator)) {
      seenIndicators.add(indicator);
      indicatorOrder.push(indicator);
    }

    if (area !== '' && !seenAreas.has(area)) {
      seenAreas.add(area);
      areaOrder.push(area);
    }

    yearSet.add(parsedDate.parsed.year);

    records.push({
      rowNumber: row.rowNumber,
      date: parsedDate.parsed,
      indicator,
      value: parsedValue.value,
      unit,
      ...(area !== '' ? { area } : {}),
    });
  }

  if (records.length === 0) {
    return {
      ok: false,
      error: {
        code: 'NO_VALID_ROWS',
        title: 'Nie udało się wczytać poprawnych wierszy',
        message: `Żaden wiersz w pliku „${source.fileName}” nie zawierał poprawnej daty (np. 2023 lub 2004-01) oraz nazwy wskaźnika.`,
        fileName: source.fileName,
        sheetName: source.sheetName,
        warnings,
      },
    };
  }

  // Sort chronologically across the entire dataset while preserving row order for ties
  records.sort((a, b) => a.date.sortKey - b.date.sortKey || a.rowNumber - b.rowNumber);

  const years = Array.from(yearSet).sort((a, b) => a - b);

  return {
    ok: true,
    dataset: {
      source,
      records,
      indicators: indicatorOrder,
      areas: areaOrder,
      years,
      granularity: resolveGranularity(records),
      warnings,
      missingValueCount,
    },
  };
}
