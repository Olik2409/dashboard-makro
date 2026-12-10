import type {
  ChartPoint,
  DataRecord,
  DatasetGranularity,
  IndicatorSeries,
  YearRange,
} from '../types/data';

export function getFullYearRange(years: number[]): YearRange {
  if (years.length === 0) {
    return { fromYear: 0, toYear: 0 };
  }
  return {
    fromYear: years[0],
    toYear: years[years.length - 1],
  };
}

export function filterRecordsByYearRange(
  records: DataRecord[],
  range: YearRange,
): DataRecord[] {
  return records.filter(
    (record) => record.date.year >= range.fromYear && record.date.year <= range.toYear,
  );
}

function resolveSeriesGranularity(records: DataRecord[]): DatasetGranularity {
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

function resolveXAxisLabel(granularity: DatasetGranularity): string {
  if (granularity === 'year') {
    return 'Data (rok)';
  }
  if (granularity === 'month') {
    return 'Data (rok-miesiąc)';
  }
  return 'Data (rok / rok-miesiąc)';
}

function resolveYAxisLabel(units: string[]): string {
  if (units.length === 0) {
    return 'Wartość';
  }
  return `Wartość (${units.join(' / ')})`;
}

export function buildIndicatorSeries(
  allRecords: DataRecord[],
  indicator: string,
  range: YearRange,
): IndicatorSeries {
  const matching = allRecords
    .filter(
      (record) =>
        record.indicator === indicator &&
        record.date.year >= range.fromYear &&
        record.date.year <= range.toYear,
    )
    .sort((a, b) => a.date.sortKey - b.date.sortKey || a.rowNumber - b.rowNumber);

  // Deduplicate identical date labels so each X-axis slot maps to one unambiguous reading
  const dedupedByDate = new Map<string, DataRecord>();
  let duplicateDatesCount = 0;

  for (const record of matching) {
    if (dedupedByDate.has(record.date.label)) {
      duplicateDatesCount += 1;
    }
    dedupedByDate.set(record.date.label, record);
  }

  const ordered = Array.from(dedupedByDate.values()).sort(
    (a, b) => a.date.sortKey - b.date.sortKey,
  );

  // Collect units across all records of this indicator in the filtered range (fallback to full indicator span if range empty)
  const unitSet = new Set<string>();
  const unitSource =
    ordered.length > 0
      ? ordered
      : allRecords.filter((record) => record.indicator === indicator);

  for (const record of unitSource) {
    if (record.unit !== '') {
      unitSet.add(record.unit);
    }
  }
  const units = Array.from(unitSet);

  let validPoints = 0;
  let missingPoints = 0;
  let minValue: number | null = null;
  let maxValue: number | null = null;
  let latestValue: number | null = null;
  let latestDateLabel: string | null = null;

  const points: ChartPoint[] = ordered.map((record, index) => {
    const prevValue = index > 0 ? ordered[index - 1].value : null;
    const nextValue = index < ordered.length - 1 ? ordered[index + 1].value : null;
    const isIsolated = record.value !== null && prevValue === null && nextValue === null;

    if (record.value === null) {
      missingPoints += 1;
    } else {
      validPoints += 1;
      if (minValue === null || record.value < minValue) {
        minValue = record.value;
      }
      if (maxValue === null || record.value > maxValue) {
        maxValue = record.value;
      }
      latestValue = record.value;
      latestDateLabel = record.date.label;
    }

    return {
      dateLabel: record.date.label,
      year: record.date.year,
      month: record.date.month,
      granularity: record.date.granularity,
      sortKey: record.date.sortKey,
      value: record.value,
      unit: record.unit,
      isIsolated,
    };
  });

  const granularity = resolveSeriesGranularity(ordered.length > 0 ? ordered : unitSource);

  return {
    indicator,
    unitLabel: units.join(' / '),
    hasMultipleUnits: units.length > 1,
    units,
    granularity,
    xAxisLabel: resolveXAxisLabel(granularity),
    yAxisLabel: resolveYAxisLabel(units),
    points,
    summary: {
      totalPoints: points.length,
      validPoints,
      missingPoints,
      minValue,
      maxValue,
      latestValue,
      latestDateLabel,
    },
    duplicateDatesCount,
  };
}

export function computeYAxisDomain(
  minValue: number | null,
  maxValue: number | null,
): [number, number] | ['auto', 'auto'] {
  if (minValue === null || maxValue === null) {
    return ['auto', 'auto'];
  }

  if (minValue === maxValue) {
    const pad = minValue === 0 ? 1 : Math.abs(minValue) * 0.15;
    return [Number((minValue - pad).toPrecision(6)), Number((maxValue + pad).toPrecision(6))];
  }

  // "Ladna" skala: 5 znacznikow (4 rowne odstepy) o kroku 1, 2, 2.5 lub 5 razy potega 10,
  // dzieki czemu os pokazuje np. 0, 5, 10, 15, 20 zamiast 0,97; 6,97; 12,97.
  const INTERVALS = 4;
  const span = maxValue - minValue;
  const magnitude = Math.pow(10, Math.floor(Math.log10(span / INTERVALS)));
  for (const multiplier of [1, 2, 2.5, 5, 10, 20, 25, 50]) {
    const step = multiplier * magnitude;
    const niceMin = Math.floor(minValue / step) * step;
    if (niceMin + INTERVALS * step >= maxValue) {
      return [Number(niceMin.toPrecision(10)), Number((niceMin + INTERVALS * step).toPrecision(10))];
    }
  }
  return [minValue, maxValue];
}
