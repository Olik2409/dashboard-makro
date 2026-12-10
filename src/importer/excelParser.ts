import * as XLSX from 'xlsx';
import type { RawCellValue, RawExcelCell, RawTableRow } from './dateParser';

export interface ParsedExcelResult {
  sheetName: string | null;
  rows: RawTableRow[];
}

function isYearOnlyFormat(fmt: string): boolean {
  const cleaned = fmt
    .replace(/"[^"]*"/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\\./g, '')
    .trim();
  return /^y+$/i.test(cleaned);
}

function toRawExcelCell(cell: XLSX.CellObject | undefined): RawCellValue {
  if (!cell || cell.v === undefined || cell.v === null) {
    return null;
  }

  const numFmt = typeof cell.z === 'string' ? cell.z : undefined;
  const isDateFmt =
    cell.t === 'd' ||
    (cell.t === 'n' && numFmt !== undefined && XLSX.SSF.is_date(numFmt));

  const rawCell: RawExcelCell = {
    kind: 'excel-cell',
    value: cell.v instanceof Date ? null : cell.v,
    formatted: typeof cell.w === 'string' ? cell.w : undefined,
    isDateFmt,
  };

  if (cell.t === 'n' && typeof cell.v === 'number' && isDateFmt) {
    const decoded = XLSX.SSF.parse_date_code(cell.v);
    if (decoded && decoded.y && decoded.m) {
      rawCell.yearFromDateSerial = decoded.y;
      rawCell.monthFromDateSerial = decoded.m;
      rawCell.isYearOnlyDateFmt = numFmt ? isYearOnlyFormat(numFmt) : false;
    }
  } else if (cell.t === 'd' && cell.v instanceof Date) {
    rawCell.yearFromDateSerial = cell.v.getUTCFullYear();
    rawCell.monthFromDateSerial = cell.v.getUTCMonth() + 1;
    rawCell.isYearOnlyDateFmt = numFmt ? isYearOnlyFormat(numFmt) : false;
    rawCell.value = cell.w ?? cell.v.toISOString().slice(0, 7);
  }

  return rawCell;
}

export function parseExcelFirstSheet(buffer: ArrayBuffer): ParsedExcelResult {
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: false,
    cellText: true,
    cellNF: true,
  });

  if (workbook.SheetNames.length === 0) {
    return { sheetName: null, rows: [] };
  }

  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  const ref = sheet?.['!ref'];

  if (!sheet || !ref) {
    return { sheetName: firstSheetName, rows: [] };
  }

  const range = XLSX.utils.decode_range(ref);
  const rows: RawTableRow[] = [];

  for (let r = range.s.r; r <= range.e.r; r += 1) {
    const cells: RawCellValue[] = [];
    let rowHasValue = false;

    for (let c = range.s.c; c <= range.e.c; c += 1) {
      const address = XLSX.utils.encode_cell({ r, c });
      const rawCell = toRawExcelCell(sheet[address]);
      if (rawCell !== null) {
        rowHasValue = true;
      }
      cells.push(rawCell);
    }

    if (rowHasValue) {
      rows.push({ rowNumber: r + 1, cells });
    }
  }

  return { sheetName: firstSheetName, rows };
}
