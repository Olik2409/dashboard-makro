import type { ImportResult, SourceFileFormat } from '../types/data';
import { parseCsvBuffer, parseCsvText } from './csvParser';
import { parseExcelFirstSheet } from './excelParser';
import { normalizeTabularRows } from './normalizeDataset';

const SUPPORTED_EXTENSIONS: Record<string, SourceFileFormat> = {
  csv: 'csv',
  xls: 'xls',
  xlsx: 'xlsx',
};

export const ACCEPTED_FILE_TYPES = '.csv,.xls,.xlsx';

function detectFileFormat(fileName: string): SourceFileFormat | null {
  const parts = fileName.toLowerCase().split('.');
  if (parts.length < 2) {
    return null;
  }
  const ext = parts[parts.length - 1];
  return SUPPORTED_EXTENSIONS[ext] ?? null;
}

export function importCsvString(
  csvText: string,
  fileName: string,
  isSample = false,
): ImportResult {
  const parsed = parseCsvText(csvText, 'UTF-8');
  return normalizeTabularRows(parsed.rows, {
    fileName,
    format: 'csv',
    delimiter: parsed.delimiter,
    encoding: parsed.encoding,
    isSample,
  });
}

export async function importSpreadsheetFile(file: File): Promise<ImportResult> {
  const format = detectFileFormat(file.name);
  if (!format) {
    return {
      ok: false,
      error: {
        code: 'UNSUPPORTED_FORMAT',
        title: 'Nieobsługiwany format pliku',
        message: `Plik „${file.name}” ma nieobsługiwane rozszerzenie. Wybierz plik w formacie CSV, XLS lub XLSX.`,
        fileName: file.name,
      },
    };
  }

  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    return {
      ok: false,
      error: {
        code: 'READ_ERROR',
        title: 'Nie udało się odczytać pliku',
        message: `Przeglądarka nie mogła otworzyć pliku „${file.name}”. Sprawdź, czy plik nie jest zablokowany przez inny program, i spróbuj ponownie.`,
        fileName: file.name,
      },
    };
  }

  if (buffer.byteLength === 0) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_FILE',
        title: 'Plik jest pusty',
        message: `Plik „${file.name}” ma rozmiar 0 bajtów. Wybierz plik z nagłówkami: data, wskaznik, wartosc i jednostka.`,
        fileName: file.name,
      },
    };
  }

  if (format === 'csv') {
    const parsed = parseCsvBuffer(buffer);
    return normalizeTabularRows(parsed.rows, {
      fileName: file.name,
      format: 'csv',
      delimiter: parsed.delimiter,
      encoding: parsed.encoding,
    });
  }

  try {
    const parsed = parseExcelFirstSheet(buffer);
    if (parsed.sheetName === null) {
      return {
        ok: false,
        error: {
          code: 'EMPTY_FILE',
          title: 'Skoroszyt nie zawiera arkuszy',
          message: `Plik „${file.name}” nie zawiera żadnego arkusza kalkulacyjnego.`,
          fileName: file.name,
        },
      };
    }

    return normalizeTabularRows(parsed.rows, {
      fileName: file.name,
      format,
      sheetName: parsed.sheetName,
    });
  } catch {
    return {
      ok: false,
      error: {
        code: 'READ_ERROR',
        title: 'Uszkodzony lub nieczytelny plik Excel',
        message: `Nie udało się przeanalizować pliku „${file.name}”. Upewnij się, że jest to prawidłowy, niezabezpieczony hasłem skoroszyt XLS lub XLSX.`,
        fileName: file.name,
      },
    };
  }
}
