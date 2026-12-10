import type { ParsedDate } from '../types/data';

export interface RawExcelCell {
  kind: 'excel-cell';
  value: string | number | boolean | null;
  formatted?: string;
  yearFromDateSerial?: number;
  monthFromDateSerial?: number;
  isYearOnlyDateFmt?: boolean;
  isDateFmt: boolean;
}

export type RawCellValue = string | number | boolean | null | undefined | RawExcelCell;

export interface RawTableRow {
  rowNumber: number;
  cells: RawCellValue[];
}

const MIN_YEAR = 1000;
const MAX_YEAR = 2999;

const YEAR_ONLY_REGEX = /^(\d{4})$/;
const YEAR_MONTH_REGEX = /^(\d{4})[-/.](\d{1,2})$/;

function isValidYear(year: number): boolean {
  return Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR;
}

function buildYearDate(year: number, raw: string): ParsedDate {
  return {
    raw,
    label: String(year),
    year,
    month: null,
    granularity: 'year',
    sortKey: year * 100,
  };
}

function buildYearMonthDate(year: number, month: number, raw: string): ParsedDate {
  const paddedMonth = String(month).padStart(2, '0');
  return {
    raw,
    label: `${year}-${paddedMonth}`,
    year,
    month,
    granularity: 'month',
    sortKey: year * 100 + month,
  };
}

export function isRawExcelCell(cell: RawCellValue): cell is RawExcelCell {
  return typeof cell === 'object' && cell !== null && cell.kind === 'excel-cell';
}

export function parseDateString(input: string): ParsedDate | null {
  const trimmed = input.replace(/[\u00A0\u202F]/g, ' ').trim();
  if (!trimmed) {
    return null;
  }

  const yearMatch = YEAR_ONLY_REGEX.exec(trimmed);
  if (yearMatch) {
    const year = Number(yearMatch[1]);
    return isValidYear(year) ? buildYearDate(year, trimmed) : null;
  }

  const yearMonthMatch = YEAR_MONTH_REGEX.exec(trimmed);
  if (yearMonthMatch) {
    const year = Number(yearMonthMatch[1]);
    const month = Number(yearMonthMatch[2]);
    if (isValidYear(year) && month >= 1 && month <= 12) {
      return buildYearMonthDate(year, month, trimmed);
    }
    return null;
  }

  return null;
}

export function parseDateCell(cell: RawCellValue): { parsed: ParsedDate | null; rawText: string } {
  if (cell === null || cell === undefined) {
    return { parsed: null, rawText: '' };
  }

  if (isRawExcelCell(cell)) {
    if (cell.value === null) {
      return { parsed: null, rawText: '' };
    }

    if (typeof cell.value === 'string') {
      return { parsed: parseDateString(cell.value), rawText: cell.value.trim() };
    }

    if (typeof cell.value === 'number') {
      if (cell.formatted) {
        const fromFormatted = parseDateString(cell.formatted);
        if (fromFormatted) {
          return { parsed: fromFormatted, rawText: cell.formatted.trim() };
        }
      }

      if (
        cell.isDateFmt &&
        cell.yearFromDateSerial !== undefined &&
        isValidYear(cell.yearFromDateSerial)
      ) {
        const rawText = (cell.formatted ?? String(cell.value)).trim();
        if (cell.isYearOnlyDateFmt) {
          return { parsed: buildYearDate(cell.yearFromDateSerial, rawText), rawText };
        }
        if (
          cell.monthFromDateSerial !== undefined &&
          cell.monthFromDateSerial >= 1 &&
          cell.monthFromDateSerial <= 12
        ) {
          return {
            parsed: buildYearMonthDate(
              cell.yearFromDateSerial,
              cell.monthFromDateSerial,
              rawText,
            ),
            rawText,
          };
        }
      }

      if (Number.isInteger(cell.value) && isValidYear(cell.value)) {
        const rawText = String(cell.value);
        return { parsed: buildYearDate(cell.value, rawText), rawText };
      }

      return { parsed: null, rawText: (cell.formatted ?? String(cell.value)).trim() };
    }

    const fallback = String(cell.value).trim();
    return { parsed: null, rawText: fallback };
  }

  if (typeof cell === 'number') {
    if (Number.isInteger(cell) && isValidYear(cell)) {
      const rawText = String(cell);
      return { parsed: buildYearDate(cell, rawText), rawText };
    }
    return { parsed: null, rawText: String(cell) };
  }

  const text = String(cell).trim();
  return { parsed: parseDateString(text), rawText: text };
}
