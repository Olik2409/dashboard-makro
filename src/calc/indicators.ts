import type { DataRecord, YearRange } from '../types/data';

export const INDICATOR_INFLATION = 'Inflacja HICP';
export const INDICATOR_UNEMPLOYMENT = 'Stopa bezrobocia';
export const AREA_POLAND = 'Polska';
export const AREA_EURO = 'Strefa euro';

export interface DualAreaPoint {
  dateLabel: string;
  year: number;
  month: number;
  sortKey: number;
  polska: number | null;
  strefaEuro: number | null;
}

export interface MiseryPoint extends DualAreaPoint {
  polskaInflation: number | null;
  polskaUnemployment: number | null;
  euroInflation: number | null;
  euroUnemployment: number | null;
}

export interface PhillipsPoint {
  dateLabel: string;
  year: number;
  month: number;
  sortKey: number;
  unemployment: number;
  inflation: number;
  miseryIndex: number;
}

export type CorrelationSign = 'negative' | 'positive' | 'zero';
export type CorrelationStrength =
  | 'very_weak'
  | 'weak'
  | 'moderate'
  | 'strong'
  | 'very_strong';

export interface PearsonResult {
  r: number | null;
  n: number;
  meanX: number | null;
  meanY: number | null;
  numerator: number | null;
  sumSqX: number | null;
  sumSqY: number | null;
  denominator: number | null;
  sign: CorrelationSign | null;
  strength: CorrelationStrength | null;
}

export interface LatestIndicatorKpi {
  indicator: string;
  area: string;
  unit: string;
  latestDateLabel: string | null;
  latestValue: number | null;
  previousYearDateLabel: string | null;
  previousYearValue: number | null;
  yoyChangePP: number | null;
  euroAreaSameMonthValue: number | null;
}

export interface LatestMiseryKpi {
  latestDateLabel: string | null;
  inflationValue: number | null;
  unemploymentValue: number | null;
  miseryIndex: number | null;
  previousYearDateLabel: string | null;
  previousYearMiseryIndex: number | null;
  yoyChangePP: number | null;
  euroAreaSameMonthMisery: number | null;
  euroAreaSameMonthInflation: number | null;
  euroAreaSameMonthUnemployment: number | null;
}

export interface CalculationCheckData {
  rangeLabel: string;
  latestCommonDateLabel: string | null;
  inflationYoY: {
    dateLabel: string | null;
    previousYearDateLabel: string | null;
    currentValue: number | null;
    previousYearValue: number | null;
    changePP: number | null;
  };
  unemploymentYoY: {
    dateLabel: string | null;
    previousYearDateLabel: string | null;
    currentValue: number | null;
    previousYearValue: number | null;
    changePP: number | null;
  };
  miseryIndex: {
    dateLabel: string | null;
    inflationValue: number | null;
    unemploymentValue: number | null;
    result: number | null;
    euroDateLabel: string | null;
    euroInflationValue: number | null;
    euroUnemploymentValue: number | null;
    euroResult: number | null;
  };
  pearson: PearsonResult;
}

export interface PhillipsInterpretation {
  headline: string;
  signLabel: string;
  strengthLabel: string;
  summary: string;
  comparisonNote: string | null;
  hasEnoughData: boolean;
}

export interface MacroDashboardComputed {
  yearRange: YearRange;
  isEmptyRange: boolean;
  inflationSeries: DualAreaPoint[];
  unemploymentSeries: DualAreaPoint[];
  miserySeries: MiseryPoint[];
  phillipsPoints: PhillipsPoint[];
  polandInflationKpi: LatestIndicatorKpi;
  polandUnemploymentKpi: LatestIndicatorKpi;
  polandMiseryKpi: LatestMiseryKpi;
  pearson: PearsonResult;
  calculationCheck: CalculationCheckData;
  interpretation: PhillipsInterpretation;
}

function cleanFloat(value: number): number {
  return Number(value.toFixed(6));
}

/**
 * Pure YoY change in percentage points: value(month t) - value(same month previous year).
 * Preserves missing data: if either value is null, returns null.
 */
export function calculateYoYChangePP(
  currentValue: number | null,
  previousYearValue: number | null,
): number | null {
  if (currentValue === null || previousYearValue === null) {
    return null;
  }
  if (!Number.isFinite(currentValue) || !Number.isFinite(previousYearValue)) {
    return null;
  }
  return cleanFloat(currentValue - previousYearValue);
}

/**
 * Pure Misery Index (wskaźnik nędzy): inflation + unemployment.
 * Returns null if either component is missing.
 */
export function calculateMiseryIndex(
  inflation: number | null,
  unemployment: number | null,
): number | null {
  if (inflation === null || unemployment === null) {
    return null;
  }
  if (!Number.isFinite(inflation) || !Number.isFinite(unemployment)) {
    return null;
  }
  return cleanFloat(inflation + unemployment);
}

/**
 * Computes the date label exactly 12 months earlier (e.g. '2026-10' -> '2025-10').
 */
export function getPreviousYearMonthLabel(dateLabel: string): string | null {
  const match = /^(\d{4})-(\d{2})$/.exec(dateLabel);
  if (!match) {
    return null;
  }
  const year = Number(match[1]) - 1;
  return `${year}-${match[2]}`;
}

export function classifyCorrelationSign(r: number): CorrelationSign {
  if (Math.abs(r) < 0.005) {
    return 'zero';
  }
  return r < 0 ? 'negative' : 'positive';
}

export function classifyCorrelationStrength(r: number): CorrelationStrength {
  const absR = Math.abs(r);
  if (absR < 0.2) {
    return 'very_weak';
  }
  if (absR < 0.4) {
    return 'weak';
  }
  if (absR < 0.6) {
    return 'moderate';
  }
  if (absR < 0.8) {
    return 'strong';
  }
  return 'very_strong';
}

/**
 * Pure Pearson correlation coefficient between x (unemployment) and y (inflation).
 */
export function calculatePearsonCorrelation(
  pairs: ReadonlyArray<{ x: number; y: number }>,
): PearsonResult {
  const n = pairs.length;
  if (n < 2) {
    return {
      r: null,
      n,
      meanX: n === 1 ? pairs[0].x : null,
      meanY: n === 1 ? pairs[0].y : null,
      numerator: null,
      sumSqX: null,
      sumSqY: null,
      denominator: null,
      sign: null,
      strength: null,
    };
  }

  let sumX = 0;
  let sumY = 0;
  for (const pair of pairs) {
    sumX += pair.x;
    sumY += pair.y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let numerator = 0;
  let sumSqX = 0;
  let sumSqY = 0;

  for (const pair of pairs) {
    const dx = pair.x - meanX;
    const dy = pair.y - meanY;
    numerator += dx * dy;
    sumSqX += dx * dx;
    sumSqY += dy * dy;
  }

  const denominator = Math.sqrt(sumSqX * sumSqY);
  if (!Number.isFinite(denominator) || denominator === 0) {
    return {
      r: null,
      n,
      meanX,
      meanY,
      numerator,
      sumSqX,
      sumSqY,
      denominator: 0,
      sign: null,
      strength: null,
    };
  }

  const rawR = numerator / denominator;
  const clampedR = Math.max(-1, Math.min(1, rawR));

  return {
    r: clampedR,
    n,
    meanX,
    meanY,
    numerator,
    sumSqX,
    sumSqY,
    denominator,
    sign: classifyCorrelationSign(clampedR),
    strength: classifyCorrelationStrength(clampedR),
  };
}

function getSignLabelPl(sign: CorrelationSign | null): string {
  if (sign === 'negative') {
    return 'ujemna';
  }
  if (sign === 'positive') {
    return 'dodatnia';
  }
  if (sign === 'zero') {
    return 'bliska zeru';
  }
  return 'brak danych';
}

function getStrengthLabelPl(strength: CorrelationStrength | null): string {
  switch (strength) {
    case 'very_weak':
      return 'bardzo słaba';
    case 'weak':
      return 'słaba';
    case 'moderate':
      return 'umiarkowana';
    case 'strong':
      return 'silna';
    case 'very_strong':
      return 'bardzo silna';
    default:
      return 'nieokreślona';
  }
}

function formatPlNumber(value: number, digits = 2): string {
  return value.toLocaleString('pl-PL', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatRangeLabel(range: YearRange): string {
  return range.fromYear === range.toYear
    ? String(range.fromYear)
    : `${range.fromYear}–${range.toYear}`;
}

export function buildPhillipsInterpretation(
  pearson: PearsonResult,
  yearRange: YearRange,
  latestMisery: LatestMiseryKpi,
  latestInflation: LatestIndicatorKpi,
  latestUnemployment: LatestIndicatorKpi,
): PhillipsInterpretation {
  const rangeText = formatRangeLabel(yearRange);

  if (pearson.r === null || pearson.sign === null || pearson.strength === null) {
    return {
      headline: `Zbyt mało wspólnych obserwacji w okresie ${rangeText}`,
      signLabel: 'brak danych',
      strengthLabel: 'nieokreślona',
      summary:
        'Aby wyznaczyć korelację Pearsona między bezrobociem a inflacją w Polsce, potrzebne są co najmniej dwie miesięczne obserwacje o zróżnicowanych wartościach w wybranym okresie.',
      comparisonNote: null,
      hasEnoughData: false,
    };
  }

  const rFormatted = formatPlNumber(pearson.r, 2);
  const signLabel = getSignLabelPl(pearson.sign);
  const strengthLabel = getStrengthLabelPl(pearson.strength);

  let headline: string;
  let phillipsMeaning: string;

  if (pearson.sign === 'negative') {
    if (pearson.strength === 'strong' || pearson.strength === 'very_strong') {
      headline = `W latach ${rangeText} zależność przypomina klasyczną krzywą Phillipsa`;
      phillipsMeaning =
        'Niższemu bezrobociu wyraźnie towarzyszyła wyższa inflacja (i odwrotnie), co zgadza się z klasycznym kierunkiem krzywej Phillipsa.';
    } else if (pearson.strength === 'moderate') {
      headline = `W latach ${rangeText} widać umiarkowaną ujemną zależność`;
      phillipsMeaning =
        'Kierunek zależności jest zgodny z klasyczną krzywą Phillipsa (niższe bezrobocie współwystępuje z wyższą inflacją), choć inne czynniki — np. szoki podażowe i polityka pieniężna — również silnie wpływają na ceny.';
    } else {
      headline = `W latach ${rangeText} zależność jest ujemna, ale ${strengthLabel}`;
      phillipsMeaning =
        'Znak korelacji jest zgodny z klasyczną krzywą Phillipsa, jednak jej siła jest niewielka — sam poziom bezrobocia słabo wyjaśnia wahania inflacji w tym okresie.';
    }
  } else if (pearson.sign === 'positive') {
    if (pearson.strength === 'strong' || pearson.strength === 'very_strong') {
      headline = `W latach ${rangeText} klasyczna krzywa Phillipsa nie działa`;
      phillipsMeaning =
        'Zależność ma znak dodatni zamiast ujemnego — wyższej inflacji towarzyszyło wyższe bezrobocie (lub oba wskaźniki spadały razem), co jest typowe m.in. dla okresów szoków podażowych lub dezinflacji przy niskim bezrobociu.';
    } else if (pearson.strength === 'moderate') {
      headline = `W latach ${rangeText} przeważa umiarkowana zależność dodatnia`;
      phillipsMeaning =
        'W wybranym okresie nie widać klasycznej ujemnej relacji krzywej Phillipsa — inflacja i bezrobocie częściej poruszały się w tym samym kierunku.';
    } else {
      headline = `W latach ${rangeText} brak wyraźnej krzywej Phillipsa`;
      phillipsMeaning =
        'Korelacja ma znak dodatni, lecz jej siła jest niewielka, co oznacza brak stabilnej zależności liniowej między bezrobociem a inflacją w tym oknie czasowym.';
    }
  } else {
    headline = `W latach ${rangeText} brak liniowej zależności między bezrobociem a inflacją`;
    phillipsMeaning =
      'Współczynnik korelacji jest bliski zeru — zmiany stopy bezrobocia nie przekładały się w prosty sposób liniowy na zmiany inflacji HICP.';
  }

  const summary = `W okresie ${rangeText} (n = ${pearson.n} mies.) korelacja Pearsona między stopą bezrobocia a inflacją HICP w Polsce wynosi r = ${rFormatted} — jest to zależność ${signLabel} i ${strengthLabel}. ${phillipsMeaning}`;

  const notes: string[] = [];
  if (
    latestInflation.latestValue !== null &&
    latestInflation.euroAreaSameMonthValue !== null &&
    latestInflation.latestDateLabel
  ) {
    const diff = cleanFloat(latestInflation.latestValue - latestInflation.euroAreaSameMonthValue);
    const relation =
      Math.abs(diff) < 0.05
        ? 'na tym samym poziomie co w strefie euro'
        : diff > 0
          ? `o ${formatPlNumber(diff, 1)} pp wyższa niż w strefie euro`
          : `o ${formatPlNumber(Math.abs(diff), 1)} pp niższa niż w strefie euro`;
    notes.push(
      `W ostatnim wspólnym miesiącu dla inflacji (${latestInflation.latestDateLabel}) HICP w Polsce (${formatPlNumber(latestInflation.latestValue, 1)}%) była ${relation} (${formatPlNumber(latestInflation.euroAreaSameMonthValue, 1)}%).`,
    );
  }

  if (
    latestUnemployment.latestValue !== null &&
    latestUnemployment.euroAreaSameMonthValue !== null &&
    latestUnemployment.latestDateLabel
  ) {
    const diff = cleanFloat(
      latestUnemployment.latestValue - latestUnemployment.euroAreaSameMonthValue,
    );
    const relation =
      Math.abs(diff) < 0.05
        ? 'zbliżona do strefy euro'
        : diff < 0
          ? `o ${formatPlNumber(Math.abs(diff), 1)} pp niższa niż w strefie euro`
          : `o ${formatPlNumber(diff, 1)} pp wyższa niż w strefie euro`;
    notes.push(
      `Stopa bezrobocia w ${latestUnemployment.latestDateLabel} wyniosła w Polsce ${formatPlNumber(latestUnemployment.latestValue, 1)}% i była ${relation} (${formatPlNumber(latestUnemployment.euroAreaSameMonthValue, 1)}%).`,
    );
  }

  if (
    latestMisery.miseryIndex !== null &&
    latestMisery.euroAreaSameMonthMisery !== null &&
    latestMisery.latestDateLabel
  ) {
    notes.push(
      `Wskaźnik nędzy dla Polski (${latestMisery.latestDateLabel}) wyniósł ${formatPlNumber(latestMisery.miseryIndex, 1)} pkt wobec ${formatPlNumber(latestMisery.euroAreaSameMonthMisery, 1)} pkt w strefie euro.`,
    );
  }

  return {
    headline,
    signLabel,
    strengthLabel,
    summary,
    comparisonNote: notes.length > 0 ? notes.join(' ') : null,
    hasEnoughData: true,
  };
}

interface MonthlyBucket {
  dateLabel: string;
  year: number;
  month: number;
  sortKey: number;
  inflationPl: number | null;
  inflationEa: number | null;
  unemploymentPl: number | null;
  unemploymentEa: number | null;
}

/**
 * Pure aggregator transforming normalized Eurostat records + active year range
 * into all dashboard series, KPIs, Pearson correlation, verification formulas, and interpretation.
 */
export function computeMacroDashboard(
  allRecords: readonly DataRecord[],
  yearRange: YearRange,
): MacroDashboardComputed {
  const bucketMap = new Map<string, MonthlyBucket>();

  for (const record of allRecords) {
    if (record.date.month === null) {
      continue;
    }
    const key = record.date.label;
    let bucket = bucketMap.get(key);
    if (!bucket) {
      bucket = {
        dateLabel: key,
        year: record.date.year,
        month: record.date.month,
        sortKey: record.date.sortKey,
        inflationPl: null,
        inflationEa: null,
        unemploymentPl: null,
        unemploymentEa: null,
      };
      bucketMap.set(key, bucket);
    }

    if (record.indicator === INDICATOR_INFLATION) {
      if (record.area === AREA_POLAND) {
        bucket.inflationPl = record.value;
      } else if (record.area === AREA_EURO) {
        bucket.inflationEa = record.value;
      }
    } else if (record.indicator === INDICATOR_UNEMPLOYMENT) {
      if (record.area === AREA_POLAND) {
        bucket.unemploymentPl = record.value;
      } else if (record.area === AREA_EURO) {
        bucket.unemploymentEa = record.value;
      }
    }
  }

  const allSortedBuckets = Array.from(bucketMap.values()).sort(
    (a, b) => a.sortKey - b.sortKey,
  );

  const filteredBuckets = allSortedBuckets.filter(
    (bucket) => bucket.year >= yearRange.fromYear && bucket.year <= yearRange.toYear,
  );

  const inflationSeries: DualAreaPoint[] = filteredBuckets.map((bucket) => ({
    dateLabel: bucket.dateLabel,
    year: bucket.year,
    month: bucket.month,
    sortKey: bucket.sortKey,
    polska: bucket.inflationPl,
    strefaEuro: bucket.inflationEa,
  }));

  const unemploymentSeries: DualAreaPoint[] = filteredBuckets.map((bucket) => ({
    dateLabel: bucket.dateLabel,
    year: bucket.year,
    month: bucket.month,
    sortKey: bucket.sortKey,
    polska: bucket.unemploymentPl,
    strefaEuro: bucket.unemploymentEa,
  }));

  const miserySeries: MiseryPoint[] = filteredBuckets.map((bucket) => ({
    dateLabel: bucket.dateLabel,
    year: bucket.year,
    month: bucket.month,
    sortKey: bucket.sortKey,
    polska: calculateMiseryIndex(bucket.inflationPl, bucket.unemploymentPl),
    strefaEuro: calculateMiseryIndex(bucket.inflationEa, bucket.unemploymentEa),
    polskaInflation: bucket.inflationPl,
    polskaUnemployment: bucket.unemploymentPl,
    euroInflation: bucket.inflationEa,
    euroUnemployment: bucket.unemploymentEa,
  }));

  const phillipsPoints: PhillipsPoint[] = [];
  for (const bucket of filteredBuckets) {
    if (bucket.inflationPl !== null && bucket.unemploymentPl !== null) {
      const misery = calculateMiseryIndex(bucket.inflationPl, bucket.unemploymentPl);
      if (misery !== null) {
        phillipsPoints.push({
          dateLabel: bucket.dateLabel,
          year: bucket.year,
          month: bucket.month,
          sortKey: bucket.sortKey,
          unemployment: bucket.unemploymentPl,
          inflation: bucket.inflationPl,
          miseryIndex: misery,
        });
      }
    }
  }

  // Latest non-null Poland inflation in filtered range + YoY lookup from FULL dataset (t - 12 months)
  let latestInfBucket: MonthlyBucket | null = null;
  for (let i = filteredBuckets.length - 1; i >= 0; i -= 1) {
    if (filteredBuckets[i].inflationPl !== null) {
      latestInfBucket = filteredBuckets[i];
      break;
    }
  }

  const prevInfDateLabel = latestInfBucket
    ? getPreviousYearMonthLabel(latestInfBucket.dateLabel)
    : null;
  const prevInfValue =
    prevInfDateLabel !== null ? (bucketMap.get(prevInfDateLabel)?.inflationPl ?? null) : null;

  const polandInflationKpi: LatestIndicatorKpi = {
    indicator: INDICATOR_INFLATION,
    area: AREA_POLAND,
    unit: '%',
    latestDateLabel: latestInfBucket?.dateLabel ?? null,
    latestValue: latestInfBucket?.inflationPl ?? null,
    previousYearDateLabel: prevInfDateLabel,
    previousYearValue: prevInfValue,
    yoyChangePP: calculateYoYChangePP(latestInfBucket?.inflationPl ?? null, prevInfValue),
    euroAreaSameMonthValue: latestInfBucket?.inflationEa ?? null,
  };

  // Latest non-null Poland unemployment in filtered range + YoY lookup from FULL dataset
  let latestUnempBucket: MonthlyBucket | null = null;
  for (let i = filteredBuckets.length - 1; i >= 0; i -= 1) {
    if (filteredBuckets[i].unemploymentPl !== null) {
      latestUnempBucket = filteredBuckets[i];
      break;
    }
  }

  const prevUnempDateLabel = latestUnempBucket
    ? getPreviousYearMonthLabel(latestUnempBucket.dateLabel)
    : null;
  const prevUnempValue =
    prevUnempDateLabel !== null ? (bucketMap.get(prevUnempDateLabel)?.unemploymentPl ?? null) : null;

  const polandUnemploymentKpi: LatestIndicatorKpi = {
    indicator: INDICATOR_UNEMPLOYMENT,
    area: AREA_POLAND,
    unit: '%',
    latestDateLabel: latestUnempBucket?.dateLabel ?? null,
    latestValue: latestUnempBucket?.unemploymentPl ?? null,
    previousYearDateLabel: prevUnempDateLabel,
    previousYearValue: prevUnempValue,
    yoyChangePP: calculateYoYChangePP(latestUnempBucket?.unemploymentPl ?? null, prevUnempValue),
    euroAreaSameMonthValue: latestUnempBucket?.unemploymentEa ?? null,
  };

  // Latest paired month in filtered range where Poland has BOTH inflation and unemployment
  let latestPairedBucket: MonthlyBucket | null = null;
  for (let i = filteredBuckets.length - 1; i >= 0; i -= 1) {
    const b = filteredBuckets[i];
    if (b.inflationPl !== null && b.unemploymentPl !== null) {
      latestPairedBucket = b;
      break;
    }
  }

  const latestMiseryVal = latestPairedBucket
    ? calculateMiseryIndex(latestPairedBucket.inflationPl, latestPairedBucket.unemploymentPl)
    : null;
  const latestEuroMiseryVal = latestPairedBucket
    ? calculateMiseryIndex(latestPairedBucket.inflationEa, latestPairedBucket.unemploymentEa)
    : null;

  const prevMiseryDateLabel = latestPairedBucket
    ? getPreviousYearMonthLabel(latestPairedBucket.dateLabel)
    : null;
  const prevMiseryBucket = prevMiseryDateLabel ? bucketMap.get(prevMiseryDateLabel) : undefined;
  const prevMiseryVal = prevMiseryBucket
    ? calculateMiseryIndex(prevMiseryBucket.inflationPl, prevMiseryBucket.unemploymentPl)
    : null;

  const polandMiseryKpi: LatestMiseryKpi = {
    latestDateLabel: latestPairedBucket?.dateLabel ?? null,
    inflationValue: latestPairedBucket?.inflationPl ?? null,
    unemploymentValue: latestPairedBucket?.unemploymentPl ?? null,
    miseryIndex: latestMiseryVal,
    previousYearDateLabel: prevMiseryDateLabel,
    previousYearMiseryIndex: prevMiseryVal,
    yoyChangePP: calculateYoYChangePP(latestMiseryVal, prevMiseryVal),
    euroAreaSameMonthMisery: latestEuroMiseryVal,
    euroAreaSameMonthInflation: latestPairedBucket?.inflationEa ?? null,
    euroAreaSameMonthUnemployment: latestPairedBucket?.unemploymentEa ?? null,
  };

  const pearson = calculatePearsonCorrelation(
    phillipsPoints.map((point) => ({ x: point.unemployment, y: point.inflation })),
  );

  const calculationCheck: CalculationCheckData = {
    rangeLabel: formatRangeLabel(yearRange),
    latestCommonDateLabel: latestPairedBucket?.dateLabel ?? null,
    inflationYoY: {
      dateLabel: polandInflationKpi.latestDateLabel,
      previousYearDateLabel: polandInflationKpi.previousYearDateLabel,
      currentValue: polandInflationKpi.latestValue,
      previousYearValue: polandInflationKpi.previousYearValue,
      changePP: polandInflationKpi.yoyChangePP,
    },
    unemploymentYoY: {
      dateLabel: polandUnemploymentKpi.latestDateLabel,
      previousYearDateLabel: polandUnemploymentKpi.previousYearDateLabel,
      currentValue: polandUnemploymentKpi.latestValue,
      previousYearValue: polandUnemploymentKpi.previousYearValue,
      changePP: polandUnemploymentKpi.yoyChangePP,
    },
    miseryIndex: {
      dateLabel: polandMiseryKpi.latestDateLabel,
      inflationValue: polandMiseryKpi.inflationValue,
      unemploymentValue: polandMiseryKpi.unemploymentValue,
      result: polandMiseryKpi.miseryIndex,
      euroDateLabel: latestPairedBucket?.dateLabel ?? null,
      euroInflationValue: polandMiseryKpi.euroAreaSameMonthInflation,
      euroUnemploymentValue: polandMiseryKpi.euroAreaSameMonthUnemployment,
      euroResult: polandMiseryKpi.euroAreaSameMonthMisery,
    },
    pearson,
  };

  const interpretation = buildPhillipsInterpretation(
    pearson,
    yearRange,
    polandMiseryKpi,
    polandInflationKpi,
    polandUnemploymentKpi,
  );

  const hasAnyNonNullValue = filteredBuckets.some(
    (b) =>
      b.inflationPl !== null ||
      b.inflationEa !== null ||
      b.unemploymentPl !== null ||
      b.unemploymentEa !== null,
  );

  return {
    yearRange,
    isEmptyRange: filteredBuckets.length === 0 || !hasAnyNonNullValue,
    inflationSeries,
    unemploymentSeries,
    miserySeries,
    phillipsPoints,
    polandInflationKpi,
    polandUnemploymentKpi,
    polandMiseryKpi,
    pearson,
    calculationCheck,
    interpretation,
  };
}
