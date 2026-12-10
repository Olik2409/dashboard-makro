export type RequiredColumn = 'data' | 'wskaznik' | 'wartosc' | 'jednostka';

export const REQUIRED_COLUMNS: readonly RequiredColumn[] = [
  'data',
  'wskaznik',
  'wartosc',
  'jednostka',
] as const;

export type DateGranularity = 'year' | 'month';
export type DatasetGranularity = DateGranularity | 'mixed';
export type CsvDelimiter = ',' | ';';
export type SourceFileFormat = 'csv' | 'xls' | 'xlsx' | 'eurostat-api';

export interface ParsedDate {
  raw: string;
  label: string;
  year: number;
  month: number | null;
  granularity: DateGranularity;
  sortKey: number;
}

export interface DataRecord {
  rowNumber: number;
  date: ParsedDate;
  indicator: string;
  value: number | null;
  unit: string;
  area?: string;
}

export interface RawMacroRecord {
  data: string;
  wskaznik: 'Inflacja HICP' | 'Stopa bezrobocia';
  wartosc: number | null;
  jednostka: '%';
  obszar: 'Polska' | 'Strefa euro';
}

export interface EurostatSourceInfo {
  inflationDatasetCode: string;
  unemploymentDatasetCode: string;
  inflationLabel: string;
  unemploymentLabel: string;
  inflationUpdated: string | null;
  unemploymentUpdated: string | null;
  fetchedAtIso: string;
}

export interface ImportWarning {
  rowNumber: number;
  message: string;
}

export interface ImportSourceMeta {
  fileName: string;
  format: SourceFileFormat;
  sheetName?: string;
  delimiter?: CsvDelimiter;
  encoding?: string;
  isSample?: boolean;
  eurostat?: EurostatSourceInfo;
}

export interface ImportedDataset {
  source: ImportSourceMeta;
  records: DataRecord[];
  indicators: string[];
  areas: string[];
  years: number[];
  granularity: DatasetGranularity;
  warnings: ImportWarning[];
  missingValueCount: number;
}

export type ImportErrorCode =
  | 'UNSUPPORTED_FORMAT'
  | 'READ_ERROR'
  | 'EMPTY_FILE'
  | 'MISSING_COLUMNS'
  | 'NO_DATA_ROWS'
  | 'NO_VALID_ROWS';

export interface ImportError {
  code: ImportErrorCode;
  title: string;
  message: string;
  fileName: string;
  sheetName?: string;
  missingColumns?: RequiredColumn[];
  detectedColumns?: string[];
  warnings?: ImportWarning[];
}

export type ImportResult =
  | { ok: true; dataset: ImportedDataset }
  | { ok: false; error: ImportError };

export interface ApiErrorInfo {
  title: string;
  message: string;
  details?: string;
}

export interface YearRange {
  fromYear: number;
  toYear: number;
}

export interface ChartPoint {
  dateLabel: string;
  year: number;
  month: number | null;
  granularity: DateGranularity;
  sortKey: number;
  value: number | null;
  unit: string;
  isIsolated: boolean;
}

export interface IndicatorSummary {
  totalPoints: number;
  validPoints: number;
  missingPoints: number;
  minValue: number | null;
  maxValue: number | null;
  latestValue: number | null;
  latestDateLabel: string | null;
}

export interface IndicatorSeries {
  indicator: string;
  unitLabel: string;
  hasMultipleUnits: boolean;
  units: string[];
  granularity: DatasetGranularity;
  xAxisLabel: string;
  yAxisLabel: string;
  points: ChartPoint[];
  summary: IndicatorSummary;
  duplicateDatesCount: number;
}
