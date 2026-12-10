import type {
  ApiErrorInfo,
  DataRecord,
  EurostatSourceInfo,
  ImportedDataset,
  ParsedDate,
  RawMacroRecord,
} from '../types/data';

export const EUROSTAT_INFLATION_DATASET_CODE = 'prc_hicp_minr';
export const EUROSTAT_UNEMPLOYMENT_DATASET_CODE = 'une_rt_m';

export const EUROSTAT_INFLATION_URL =
  'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_minr?format=JSON&lang=EN&unit=RCH_A&coicop18=TOTAL&geo=PL&geo=EA21&sinceTimePeriod=2004-01';

export const EUROSTAT_UNEMPLOYMENT_URL =
  'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/une_rt_m?format=JSON&lang=EN&s_adj=SA&age=TOTAL&sex=T&unit=PC_ACT&geo=PL&geo=EA21&sinceTimePeriod=2004-01';

export const GEO_AREA_LABELS: Record<string, 'Polska' | 'Strefa euro'> = {
  PL: 'Polska',
  EA21: 'Strefa euro',
};

export interface JsonStatDimension {
  label?: string;
  category?: {
    index?: Record<string, number> | string[];
    label?: Record<string, string>;
  };
}

export interface JsonStatDataset {
  version?: string;
  class?: string;
  label?: string;
  source?: string;
  updated?: string;
  value?: Record<string, number | null> | Array<number | null>;
  status?: Record<string, string>;
  id?: string[];
  size?: number[];
  dimension?: Record<string, JsonStatDimension>;
}

export interface ParsedEurostatSeriesResult {
  datasetCode: string;
  label: string;
  updated: string | null;
  records: RawMacroRecord[];
}

export type EurostatFetchResult =
  | {
      ok: true;
      dataset: ImportedDataset;
      rawRecords: RawMacroRecord[];
      meta: EurostatSourceInfo;
    }
  | {
      ok: false;
      error: ApiErrorInfo;
    };

const YEAR_MONTH_PATTERN = /^(\d{4})-(\d{2})$/;

function normalizeCategoryIndex(
  index: Record<string, number> | string[] | undefined,
): Array<[string, number]> {
  if (!index) {
    return [];
  }
  if (Array.isArray(index)) {
    return index.map((code, pos) => [code, pos]);
  }
  return Object.entries(index).sort((a, b) => a[1] - b[1]);
}

function readJsonStatValue(
  values: Record<string, number | null> | Array<number | null> | undefined,
  flatIndex: number,
): number | null {
  if (!values) {
    return null;
  }

  let raw: number | null | undefined;
  if (Array.isArray(values)) {
    raw = values[flatIndex];
  } else {
    const key = String(flatIndex);
    if (!Object.prototype.hasOwnProperty.call(values, key)) {
      return null;
    }
    raw = values[key];
  }

  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return null;
  }
  return raw;
}

function parseYearMonth(period: string): ParsedDate | null {
  const match = YEAR_MONTH_PATTERN.exec(period.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isInteger(year) || month < 1 || month > 12) {
    return null;
  }
  return {
    raw: period,
    label: `${year}-${String(month).padStart(2, '0')}`,
    year,
    month,
    granularity: 'month',
    sortKey: year * 100 + month,
  };
}

/**
 * Parses a JSON-stat 2.0 Eurostat response into canonical records:
 * { data, wskaznik, wartosc, jednostka, obszar }.
 * Computes flat index using dimension strides (for geo + time with unit other dimensions:
 * geoIndex * timeCount + timeIndex). Missing keys remain null (brak danych).
 */
export function parseJsonStatResponse(
  payload: JsonStatDataset,
  indicatorName: 'Inflacja HICP' | 'Stopa bezrobocia',
  datasetCode: string,
): ParsedEurostatSeriesResult {
  if (
    !payload ||
    typeof payload !== 'object' ||
    !Array.isArray(payload.id) ||
    !Array.isArray(payload.size) ||
    payload.id.length !== payload.size.length ||
    !payload.dimension
  ) {
    throw new Error(`Nieprawidłowa struktura JSON-stat 2.0 w zbiorze ${datasetCode}.`);
  }

  const geoDimPos = payload.id.indexOf('geo');
  const timeDimPos = payload.id.indexOf('time');

  if (geoDimPos === -1 || timeDimPos === -1) {
    throw new Error(`Brak wymaganych wymiarów geo/time w odpowiedzi Eurostat (${datasetCode}).`);
  }

  const geoEntries = normalizeCategoryIndex(payload.dimension.geo?.category?.index);
  const timeEntries = normalizeCategoryIndex(payload.dimension.time?.category?.index);

  if (geoEntries.length === 0 || timeEntries.length === 0) {
    throw new Error(`Puste wymiary geo lub time w zbiorze ${datasetCode}.`);
  }

  // Compute row-major strides from payload.size; for [..., geo, time] this gives
  // geoStride === timeCount and timeStride === 1 -> flatIndex = geoIndex * timeCount + timeIndex.
  const strides: number[] = new Array(payload.size.length).fill(1);
  for (let i = payload.size.length - 2; i >= 0; i -= 1) {
    strides[i] = strides[i + 1] * payload.size[i + 1];
  }
  const geoStride = strides[geoDimPos];
  const timeStride = strides[timeDimPos];

  const records: RawMacroRecord[] = [];

  for (const [geoCode, geoIndex] of geoEntries) {
    const areaLabel = GEO_AREA_LABELS[geoCode];
    if (!areaLabel) {
      continue;
    }

    for (const [timeCode, timeIndex] of timeEntries) {
      if (!YEAR_MONTH_PATTERN.test(timeCode)) {
        continue;
      }

      const flatIndex = geoIndex * geoStride + timeIndex * timeStride;
      const value = readJsonStatValue(payload.value, flatIndex);

      records.push({
        data: timeCode,
        wskaznik: indicatorName,
        wartosc: value,
        jednostka: '%',
        obszar: areaLabel,
      });
    }
  }

  return {
    datasetCode,
    label: typeof payload.label === 'string' ? payload.label : datasetCode,
    updated: typeof payload.updated === 'string' ? payload.updated : null,
    records,
  };
}

export function buildDatasetFromEurostatResults(
  inflation: ParsedEurostatSeriesResult,
  unemployment: ParsedEurostatSeriesResult,
): { dataset: ImportedDataset; rawRecords: RawMacroRecord[]; meta: EurostatSourceInfo } {
  const rawRecords: RawMacroRecord[] = [...inflation.records, ...unemployment.records];

  const records: DataRecord[] = [];
  const yearSet = new Set<number>();
  const indicatorOrder: string[] = [];
  const seenIndicators = new Set<string>();
  const areaOrder: string[] = [];
  const seenAreas = new Set<string>();
  let missingValueCount = 0;

  rawRecords.forEach((raw, index) => {
    const parsedDate = parseYearMonth(raw.data);
    if (!parsedDate) {
      return;
    }

    if (raw.wartosc === null) {
      missingValueCount += 1;
    }

    yearSet.add(parsedDate.year);

    if (!seenIndicators.has(raw.wskaznik)) {
      seenIndicators.add(raw.wskaznik);
      indicatorOrder.push(raw.wskaznik);
    }

    if (!seenAreas.has(raw.obszar)) {
      seenAreas.add(raw.obszar);
      areaOrder.push(raw.obszar);
    }

    records.push({
      rowNumber: index + 1,
      date: parsedDate,
      indicator: raw.wskaznik,
      value: raw.wartosc,
      unit: raw.jednostka,
      area: raw.obszar,
    });
  });

  records.sort(
    (a, b) =>
      a.date.sortKey - b.date.sortKey ||
      a.indicator.localeCompare(b.indicator, 'pl') ||
      (a.area ?? '').localeCompare(b.area ?? '', 'pl'),
  );

  // Re-index row numbers in chronological order for clean table inspection
  records.forEach((record, index) => {
    record.rowNumber = index + 1;
  });

  const years = Array.from(yearSet).sort((a, b) => a - b);

  const meta: EurostatSourceInfo = {
    inflationDatasetCode: inflation.datasetCode,
    unemploymentDatasetCode: unemployment.datasetCode,
    inflationLabel: inflation.label,
    unemploymentLabel: unemployment.label,
    inflationUpdated: inflation.updated,
    unemploymentUpdated: unemployment.updated,
    fetchedAtIso: new Date().toISOString(),
  };

  const dataset: ImportedDataset = {
    source: {
      fileName: 'Eurostat Statistics API (prc_hicp_minr, une_rt_m)',
      format: 'eurostat-api',
      eurostat: meta,
    },
    records,
    indicators: indicatorOrder,
    areas: areaOrder,
    years,
    granularity: 'month',
    warnings: [],
    missingValueCount,
  };

  return { dataset, rawRecords, meta };
}

async function fetchSingleJsonStat(
  url: string,
  datasetCode: string,
  signal?: AbortSignal,
): Promise<JsonStatDataset> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new Error(
      `Nie udało się połączyć z serwerem Eurostat podczas pobierania zbioru ${datasetCode}. Sprawdź połączenie z internetem.`,
    );
  }

  if (!response.ok) {
    throw new Error(
      `Serwer Eurostat zwrócił błąd HTTP ${response.status} dla zbioru ${datasetCode}.`,
    );
  }

  try {
    return (await response.json()) as JsonStatDataset;
  } catch {
    throw new Error(`Odpowiedź Eurostat dla zbioru ${datasetCode} nie jest poprawnym plikiem JSON.`);
  }
}

export async function fetchEurostatDashboardData(
  signal?: AbortSignal,
): Promise<EurostatFetchResult> {
  try {
    const [inflationPayload, unemploymentPayload] = await Promise.all([
      fetchSingleJsonStat(EUROSTAT_INFLATION_URL, EUROSTAT_INFLATION_DATASET_CODE, signal),
      fetchSingleJsonStat(EUROSTAT_UNEMPLOYMENT_URL, EUROSTAT_UNEMPLOYMENT_DATASET_CODE, signal),
    ]);

    const inflationParsed = parseJsonStatResponse(
      inflationPayload,
      'Inflacja HICP',
      EUROSTAT_INFLATION_DATASET_CODE,
    );
    const unemploymentParsed = parseJsonStatResponse(
      unemploymentPayload,
      'Stopa bezrobocia',
      EUROSTAT_UNEMPLOYMENT_DATASET_CODE,
    );

    const built = buildDatasetFromEurostatResults(inflationParsed, unemploymentParsed);

    if (built.dataset.records.length === 0) {
      return {
        ok: false,
        error: {
          title: 'Brak danych w odpowiedzi Eurostat',
          message:
            'API Eurostat odpowiedziało poprawnie, ale nie zwróciło obserwacji dla Polski (PL) i strefy euro (EA21).',
        },
      };
    }

    return {
      ok: true,
      dataset: built.dataset,
      rawRecords: built.rawRecords,
      meta: built.meta,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    const details = err instanceof Error ? err.message : 'Nieznany błąd połączenia.';
    return {
      ok: false,
      error: {
        title: 'Błąd połączenia z API Eurostat',
        message:
          'Nie udało się pobrać danych o inflacji (prc_hicp_minr) i bezrobociu (une_rt_m) bezpośrednio w przeglądarce. Możesz ponowić próbę lub wczytać własny plik CSV/XLS/XLSX.',
        details,
      },
    };
  }
}
