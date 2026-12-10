import { useMemo } from 'react';
import { Info } from 'lucide-react';
import type { ImportedDataset, YearRange } from '../types/data';
import { buildIndicatorSeries } from './chartData';
import { IndicatorLineChart } from './IndicatorLineChart';

const SERIES_STROKE_COLORS = ['#1D4ED8', '#0F766E'] as const;

interface IndicatorChartsSectionProps {
  dataset: ImportedDataset;
  selectedIndicators: string[];
  yearRange: YearRange;
}

export function IndicatorChartsSection({
  dataset,
  selectedIndicators,
  yearRange,
}: IndicatorChartsSectionProps) {
  const seriesList = useMemo(
    () =>
      selectedIndicators.map((indicator) =>
        buildIndicatorSeries(dataset.records, indicator, yearRange),
      ),
    [dataset.records, selectedIndicators, yearRange],
  );

  return (
    <div className="space-y-6">
      {dataset.indicators.length === 1 && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-[#E2E6EC] bg-white px-5 py-3.5 text-sm text-[#4B5563]"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
          <span>
            W pliku znaleziono 1 wskaźnik ({dataset.indicators[0]}). Aplikacja wyświetla do dwóch
            osobnych wykresów liniowych — po dodaniu drugiego wskaźnika w kolumnie{' '}
            <span className="font-mono text-[13px] text-[#111827]">wskaznik</span> pojawi się drugi
            wykres.
          </span>
        </div>
      )}

      {seriesList.map((series, index) => (
        <IndicatorLineChart
          key={`${index}-${series.indicator}`}
          series={series}
          strokeColor={SERIES_STROKE_COLORS[index % SERIES_STROKE_COLORS.length]}
          yearRange={yearRange}
          chartNumber={index + 1}
        />
      ))}
    </div>
  );
}
