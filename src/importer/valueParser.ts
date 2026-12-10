import { isRawExcelCell, type RawCellValue } from './dateParser';

export interface ParsedValueResult {
  value: number | null;
  invalid: boolean;
  rawText: string;
}

const STRICT_NUMBER_REGEX = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

function normalizeNumericString(raw: string): string | null {
  const compact = raw
    .replace(/[\s\u00A0\u202F]/g, '')
    .replace(/\u2212/g, '-');

  if (!compact) {
    return null;
  }

  const lastComma = compact.lastIndexOf(',');
  const lastDot = compact.lastIndexOf('.');

  let normalized = compact;

  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      // European format with dot thousands separator, e.g. 1.234,56
      normalized = compact.replace(/\./g, '').replace(',', '.');
    } else {
      // Anglo format with comma thousands separator, e.g. 1,234.56
      normalized = compact.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    const commaCount = (compact.match(/,/g) ?? []).length;
    if (commaCount === 1) {
      normalized = compact.replace(',', '.');
    } else {
      normalized = compact.replace(/,/g, '');
    }
  } else if (lastDot !== -1) {
    const dotCount = (compact.match(/\./g) ?? []).length;
    if (dotCount > 1) {
      normalized = compact.replace(/\./g, '');
    }
  }

  if (!STRICT_NUMBER_REGEX.test(normalized)) {
    return null;
  }

  return normalized;
}

export function parseValueCell(cell: RawCellValue): ParsedValueResult {
  const unwrapped = isRawExcelCell(cell) ? cell.value : cell;

  if (unwrapped === null || unwrapped === undefined) {
    return { value: null, invalid: false, rawText: '' };
  }

  if (typeof unwrapped === 'number') {
    if (Number.isFinite(unwrapped)) {
      return { value: unwrapped, invalid: false, rawText: String(unwrapped) };
    }
    return { value: null, invalid: true, rawText: String(unwrapped) };
  }

  if (typeof unwrapped === 'boolean') {
    return { value: null, invalid: true, rawText: String(unwrapped) };
  }

  const rawText = unwrapped.replace(/[\u00A0\u202F]/g, ' ').trim();
  if (rawText === '') {
    // Empty values remain missing data (null), never coerced to 0
    return { value: null, invalid: false, rawText: '' };
  }

  const normalized = normalizeNumericString(rawText);
  if (normalized === null) {
    return { value: null, invalid: true, rawText };
  }

  const numeric = Number(normalized);
  if (!Number.isFinite(numeric)) {
    return { value: null, invalid: true, rawText };
  }

  return { value: numeric, invalid: false, rawText };
}
