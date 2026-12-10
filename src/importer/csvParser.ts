import type { CsvDelimiter } from '../types/data';
import type { RawTableRow } from './dateParser';

const EXPECTED_HEADER_TOKENS = new Set([
  'data',
  'wskaznik',
  'wskaźnik',
  'wartosc',
  'wartość',
  'jednostka',
]);

export interface ParsedCsvResult {
  rows: RawTableRow[];
  delimiter: CsvDelimiter;
  encoding: string;
}

export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

export function decodeCsvBuffer(buffer: ArrayBuffer): { text: string; encoding: string } {
  try {
    const utf8Text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    return { text: stripBom(utf8Text), encoding: 'UTF-8' };
  } catch {
    try {
      const win1250Text = new TextDecoder('windows-1250').decode(buffer);
      return { text: stripBom(win1250Text), encoding: 'Windows-1250' };
    } catch {
      const fallbackText = new TextDecoder('utf-8').decode(buffer);
      return { text: stripBom(fallbackText), encoding: 'UTF-8' };
    }
  }
}

export function parseCsvRows(text: string, delimiter: CsvDelimiter): RawTableRow[] {
  const cleaned = stripBom(text);
  const rows: RawTableRow[] = [];

  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;
  let lineNumber = 1;
  let rowStartLine = 1;
  let hasContentInRow = false;

  const pushRow = () => {
    currentRow.push(currentField);
    if (hasContentInRow || currentField.trim() !== '') {
      rows.push({ rowNumber: rowStartLine, cells: currentRow });
    }
    currentRow = [];
    currentField = '';
    hasContentInRow = false;
  };

  for (let i = 0; i < cleaned.length; i += 1) {
    const char = cleaned[i];
    const nextChar = cleaned[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        if (char === '\r' && nextChar === '\n') {
          currentField += '\n';
          i += 1;
          lineNumber += 1;
        } else if (char === '\r' || char === '\n') {
          currentField += '\n';
          lineNumber += 1;
        } else {
          currentField += char;
        }
      }
      continue;
    }

    if (char === '"' && currentField.length === 0) {
      inQuotes = true;
      hasContentInRow = true;
      continue;
    }

    if (char === delimiter) {
      if (currentField.trim() !== '') {
        hasContentInRow = true;
      }
      currentRow.push(currentField);
      currentField = '';
      continue;
    }

    if (char === '\r' && nextChar === '\n') {
      pushRow();
      i += 1;
      lineNumber += 1;
      rowStartLine = lineNumber;
      continue;
    }

    if (char === '\r' || char === '\n') {
      pushRow();
      lineNumber += 1;
      rowStartLine = lineNumber;
      continue;
    }

    if (currentRow.length === 0 && currentField.length === 0) {
      rowStartLine = lineNumber;
    }
    if (char.trim() !== '') {
      hasContentInRow = true;
    }
    currentField += char;
  }

  if (currentRow.length > 0 || currentField.trim() !== '' || hasContentInRow) {
    pushRow();
  }

  return rows;
}

function scoreDelimiter(rows: RawTableRow[]): { headerMatches: number; consistencyScore: number } {
  const sample = rows.slice(0, 12);
  if (sample.length === 0) {
    return { headerMatches: 0, consistencyScore: 0 };
  }

  const headerCells = sample[0].cells.map((cell) =>
    String(cell ?? '')
      .trim()
      .toLowerCase(),
  );
  const headerMatches = headerCells.filter((token) => EXPECTED_HEADER_TOKENS.has(token)).length;

  const headerCount = headerCells.length;
  if (headerCount <= 1) {
    return { headerMatches, consistencyScore: 0 };
  }

  const matchingLengths = sample.filter((row) => row.cells.length === headerCount).length;
  const consistencyScore = matchingLengths * 10 + Math.min(headerCount, 8);
  return { headerMatches, consistencyScore };
}

export function detectCsvDelimiter(text: string): CsvDelimiter {
  const candidates: CsvDelimiter[] = [';', ','];
  const parsedByDelimiter = candidates.map((delimiter) => ({
    delimiter,
    score: scoreDelimiter(parseCsvRows(text, delimiter)),
  }));

  const [semi, comma] = parsedByDelimiter;
  if (semi.score.headerMatches !== comma.score.headerMatches) {
    return semi.score.headerMatches > comma.score.headerMatches ? ';' : ',';
  }
  if (semi.score.consistencyScore !== comma.score.consistencyScore) {
    return semi.score.consistencyScore > comma.score.consistencyScore ? ';' : ',';
  }
  return ',';
}

export function parseCsvText(text: string, encoding = 'UTF-8'): ParsedCsvResult {
  const cleaned = stripBom(text);
  const delimiter = detectCsvDelimiter(cleaned);
  const rows = parseCsvRows(cleaned, delimiter);
  return { rows, delimiter, encoding };
}

export function parseCsvBuffer(buffer: ArrayBuffer): ParsedCsvResult {
  const { text, encoding } = decodeCsvBuffer(buffer);
  return parseCsvText(text, encoding);
}
