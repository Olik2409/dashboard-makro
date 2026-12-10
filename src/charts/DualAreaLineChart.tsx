import { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DualAreaPoint, MiseryPoint } from '../calc/indicators';
import type { YearRange } from '../types/data';
import { computeYAxisDomain } from './chartData';
import {
  formatAxisTick,
  formatOneDecimal,
  formatYearSpan,
  pluralizePolish,
} from './formatters';

export const POLAND_STROKE = '#1D4ED8';
export const EURO_STROKE = '#0F766E';

interface DualAreaLineChartProps {
  id: string;
  title: string;
  subtitle: string;
  data: ReadonlyArray<DualAreaPoint | MiseryPoint>;
  unitLabel: string;
  yAxisLabel: string;
  xAxisLabel?: string;
  yearRange: YearRange;
  sourceLabel: string;
  showMiseryBreakdown?: boolean;
}

interface DualTooltipProps {
  active?: boolean;
  label?: string | number;
  pointByLabel: Map<string, DualAreaPoint | MiseryPoint>;
  unitLabel: string;
  showMiseryBreakdown: boolean;
}

function isMiseryPoint(point: DualAreaPoint | MiseryPoint): point is MiseryPoint {
  return 'polskaInflation' in point;
}

function DualAreaTooltip({
  active,
  label,
  pointByLabel,
  unitLabel,
  showMiseryBreakdown,
}: DualTooltipProps) {
  if (!active || label === undefined || label === null) {
    return null;
  }
  const point = pointByLabel.get(String(label));
  if (!point) {
    return null;
  }

  const formatReading = (val: number | null) =>
    val === null ? 'Brak danych' : `${formatOneDecimal(val)} ${unitLabel}`;

  return (
    <div className="min-w-[205px] rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 shadow-sm">
      <div className="font-mono text-xs font-medium tabular-nums text-[#4B5563]">
        {point.dateLabel}
      </div>

      <div className="mt-2 space-y-1.5 text-[13px]">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-[#1F2937]">
            <svg className="h-1 w-3.5 shrink-0" viewBox="0 0 14 4" aria-hidden="true">
              <line x1="0" y1="2" x2="14" y2="2" stroke={POLAND_STROKE} strokeWidth="2.5" />
            </svg>
            Polska
          </span>
          <span
            className={
              point.polska === null
                ? 'text-xs italic text-[#64748B]'
                : 'font-mono font-medium tabular-nums text-[#111827]'
            }
          >
            {formatReading(point.polska)}
          </span>
        </div>

        {showMiseryBreakdown &&
          isMiseryPoint(point) &&
          point.polskaInflation !== null &&
          point.polskaUnemployment !== null && (
            <div className="pl-5 font-mono text-[11px] tabular-nums text-[#64748B]">
              {formatOneDecimal(point.polskaInflation)}% +{' '}
              {formatOneDecimal(point.polskaUnemployment)}%
            </div>
          )}

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-[#1F2937]">
            <svg className="h-1 w-3.5 shrink-0" viewBox="0 0 14 4" aria-hidden="true">
              <line
                x1="0"
                y1="2"
                x2="14"
                y2="2"
                stroke={EURO_STROKE}
                strokeWidth="2"
                strokeDasharray="4 2.5"
              />
            </svg>
            Strefa euro
          </span>
          <span
            className={
              point.strefaEuro === null
                ? 'text-xs italic text-[#64748B]'
                : 'font-mono font-medium tabular-nums text-[#111827]'
            }
          >
            {formatReading(point.strefaEuro)}
          </span>
        </div>

        {showMiseryBreakdown &&
          isMiseryPoint(point) &&
          point.euroInflation !== null &&
          point.euroUnemployment !== null && (
            <div className="pl-5 font-mono text-[11px] tabular-nums text-[#64748B]">
              {formatOneDecimal(point.euroInflation)}% + {formatOneDecimal(point.euroUnemployment)}%
            </div>
          )}
      </div>
    </div>
  );
}

export function DualAreaLineChart({
  id,
  title,
  subtitle,
  data,
  unitLabel,
  yAxisLabel,
  xAxisLabel = 'Data (rok-miesiąc)',
  yearRange,
  sourceLabel,
  showMiseryBreakdown = false,
}: DualAreaLineChartProps) {
  const { pointByLabel, minVal, maxVal, validPoland, validEuro, missingCount } = useMemo(() => {
    const map = new Map<string, DualAreaPoint | MiseryPoint>();
    let min: number | null = null;
    let max: number | null = null;
    let plCount = 0;
    let eaCount = 0;
    let missing = 0;

    for (const point of data) {
      map.set(point.dateLabel, point);
      if (point.polska !== null) {
        plCount += 1;
        min = min === null ? point.polska : Math.min(min, point.polska);
        max = max === null ? point.polska : Math.max(max, point.polska);
      } else {
        missing += 1;
      }

      if (point.strefaEuro !== null) {
        eaCount += 1;
        min = min === null ? point.strefaEuro : Math.min(min, point.strefaEuro);
        max = max === null ? point.strefaEuro : Math.max(max, point.strefaEuro);
      } else {
        missing += 1;
      }
    }

    return {
      pointByLabel: map,
      minVal: min,
      maxVal: max,
      validPoland: plCount,
      validEuro: eaCount,
      missingCount: missing,
    };
  }, [data]);

  const yDomain = useMemo(() => computeYAxisDomain(minVal, maxVal), [minVal, maxVal]);
  const crossesZero = minVal !== null && maxVal !== null && minVal < 0 && maxVal > 0;
  const hasAnyData = validPoland > 0 || validEuro > 0;
  const rangeText = formatYearSpan(yearRange.fromYear, yearRange.toYear);

  return (
    <article
      aria-labelledby={id}
      className="rounded-lg border border-[#E2E6EC] bg-white p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 id={id} className="text-lg font-semibold tracking-tight text-[#111827] sm:text-[19px]">
            {title}
          </h2>
          <p className="mt-1 text-[13px] text-[#64748B]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-medium text-[#374151]">
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <svg className="h-1 w-5 shrink-0" viewBox="0 0 20 4" aria-hidden="true">
              <line x1="0" y1="2" x2="20" y2="2" stroke={POLAND_STROKE} strokeWidth="2.5" />
            </svg>
            Polska (PL)
          </span>
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <svg className="h-1 w-5 shrink-0" viewBox="0 0 20 4" aria-hidden="true">
              <line
                x1="0"
                y1="2"
                x2="20"
                y2="2"
                stroke={EURO_STROKE}
                strokeWidth="2"
                strokeDasharray="5 3"
              />
            </svg>
            Strefa euro (EA21)
          </span>
        </div>
      </div>

      <div className="mt-5 h-[310px] w-full min-w-0 sm:h-[340px]">
        {!hasAnyData ? (
          <div className="flex h-full items-center justify-center rounded-md border border-dashed border-[#CBD5E1] bg-[#F9FAFB] px-6 text-center text-sm text-[#4B5563]">
            Brak obserwacji dla tego wykresu w wybranym zakresie lat ({rangeText}).
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data as DualAreaPoint[]}
              margin={{ top: 12, right: 20, bottom: 28, left: 16 }}
              accessibilityLayer
            >
              <CartesianGrid vertical={false} stroke="#E8ECF1" />
              {crossesZero && (
                <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              )}
              <XAxis
                dataKey="dateLabel"
                stroke="#CBD5E1"
                tickLine={{ stroke: '#CBD5E1' }}
                tick={{
                  fill: '#4B5563',
                  fontSize: 11.5,
                  fontFamily: 'IBM Plex Mono, ui-monospace, monospace',
                }}
                tickMargin={8}
                minTickGap={38}
                label={{
                  value: xAxisLabel,
                  position: 'insideBottom',
                  offset: -18,
                  fill: '#374151',
                  fontSize: 12.5,
                  fontWeight: 500,
                }}
              />
              <YAxis
                domain={yDomain}
                width={74}
                axisLine={false}
                tickLine={false}
                tickFormatter={formatAxisTick}
                tick={{
                  fill: '#4B5563',
                  fontSize: 11.5,
                  fontFamily: 'IBM Plex Mono, ui-monospace, monospace',
                }}
                tickMargin={8}
                label={{
                  value: yAxisLabel,
                  angle: -90,
                  position: 'insideLeft',
                  offset: 4,
                  style: {
                    textAnchor: 'middle',
                    fill: '#374151',
                    fontSize: 12.5,
                    fontWeight: 500,
                  },
                }}
              />
              <Tooltip
                cursor={{ stroke: '#CBD5E1', strokeWidth: 1, strokeDasharray: '3 3' }}
                content={
                  <DualAreaTooltip
                    pointByLabel={pointByLabel}
                    unitLabel={unitLabel}
                    showMiseryBreakdown={showMiseryBreakdown}
                  />
                }
              />
              <Line
                type="linear"
                dataKey="strefaEuro"
                name="Strefa euro"
                stroke={EURO_STROKE}
                strokeWidth={2}
                strokeDasharray="5 3"
                connectNulls={false}
                isAnimationActive={false}
                dot={data.length <= 24 ? { r: 2.5, fill: EURO_STROKE, strokeWidth: 0 } : false}
                activeDot={{ r: 4.5, fill: EURO_STROKE, stroke: '#FFFFFF', strokeWidth: 2 }}
              />
              <Line
                type="linear"
                dataKey="polska"
                name="Polska"
                stroke={POLAND_STROKE}
                strokeWidth={2.25}
                connectNulls={false}
                isAnimationActive={false}
                dot={data.length <= 24 ? { r: 3, fill: POLAND_STROKE, strokeWidth: 0 } : false}
                activeDot={{ r: 5, fill: POLAND_STROKE, stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#EEF1F5] pt-3 text-xs tabular-nums text-[#64748B]">
        <span>{sourceLabel}</span>
        <span>
          PL: {pluralizePolish(validPoland, 'mies.', 'mies.', 'mies.')}
          <span aria-hidden="true" className="mx-1.5">
            ·
          </span>
          EA21: {pluralizePolish(validEuro, 'mies.', 'mies.', 'mies.')}
          {missingCount > 0 && (
            <>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              {pluralizePolish(missingCount, 'brak danych', 'braki danych', 'braków danych')}
            </>
          )}
        </span>
      </div>
    </article>
  );
}
