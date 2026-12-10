import { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChartPoint, IndicatorSeries, YearRange } from '../types/data';
import { computeYAxisDomain } from './chartData';
import {
  formatAxisTick,
  formatNumericValue,
  formatValueWithUnit,
  formatYearSpan,
  pluralizePolish,
} from './formatters';

interface IndicatorLineChartProps {
  series: IndicatorSeries;
  strokeColor: string;
  yearRange: YearRange;
  chartNumber: number;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string | number;
  pointByLabel: Map<string, ChartPoint>;
  fallbackUnit: string;
  strokeColor: string;
}

function SeriesTooltip({
  active,
  label,
  pointByLabel,
  fallbackUnit,
  strokeColor,
}: CustomTooltipProps) {
  if (!active || label === undefined || label === null) {
    return null;
  }

  const key = String(label);
  const point = pointByLabel.get(key);
  if (!point) {
    return null;
  }

  const unit = point.unit || fallbackUnit;
  const isMissing = point.value === null;

  return (
    <div className="rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 shadow-sm">
      <div className="font-mono text-xs tabular-nums text-[#64748B]">{point.dateLabel}</div>
      <div className="mt-1 flex items-center gap-2">
        <svg className="h-1 w-3.5 shrink-0" viewBox="0 0 14 4" aria-hidden="true">
          <line
            x1="0"
            y1="2"
            x2="14"
            y2="2"
            stroke={isMissing ? '#94A3B8' : strokeColor}
            strokeWidth="2.25"
            strokeDasharray={isMissing ? '3 2' : undefined}
          />
        </svg>
        <span
          className={
            isMissing
              ? 'text-sm italic text-[#64748B]'
              : 'font-mono text-sm font-medium tabular-nums text-[#111827]'
          }
        >
          {formatValueWithUnit(point.value, unit)}
        </span>
      </div>
    </div>
  );
}

interface CustomDotProps {
  cx?: number;
  cy?: number;
  value?: number | null;
  payload?: ChartPoint;
  showAllDots: boolean;
  strokeColor: string;
}

function SeriesDot({ cx, cy, value, payload, showAllDots, strokeColor }: CustomDotProps) {
  if (
    value === null ||
    value === undefined ||
    typeof cx !== 'number' ||
    typeof cy !== 'number' ||
    Number.isNaN(cx) ||
    Number.isNaN(cy)
  ) {
    return null;
  }

  const isIsolated = payload?.isIsolated ?? false;
  if (!showAllDots && !isIsolated) {
    return null;
  }

  return (
    <circle
      cx={cx}
      cy={cy}
      r={isIsolated ? 4.5 : 3}
      fill={strokeColor}
      stroke="#FFFFFF"
      strokeWidth={1.5}
    />
  );
}

export function IndicatorLineChart({
  series,
  strokeColor,
  yearRange,
  chartNumber,
}: IndicatorLineChartProps) {
  const { summary, points } = series;

  const pointByLabel = useMemo(() => {
    const map = new Map<string, ChartPoint>();
    for (const point of points) {
      map.set(point.dateLabel, point);
    }
    return map;
  }, [points]);

  const yDomain = useMemo(
    () => computeYAxisDomain(summary.minValue, summary.maxValue),
    [summary.minValue, summary.maxValue],
  );

  const showAllDots = points.length <= 32;
  const rangeText = formatYearSpan(yearRange.fromYear, yearRange.toYear);

  return (
    <article
      aria-labelledby={`chart-title-${chartNumber}`}
      className="rounded-lg border border-[#E2E6EC] bg-white p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <svg className="h-1 w-5 shrink-0" viewBox="0 0 20 4" aria-hidden="true">
              <line x1="0" y1="2" x2="20" y2="2" stroke={strokeColor} strokeWidth="2.5" />
            </svg>
            <h2
              id={`chart-title-${chartNumber}`}
              className="text-lg font-semibold tracking-tight text-[#111827] sm:text-[19px]"
            >
              {series.indicator}
            </h2>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#64748B] tabular-nums">
            <span>
              {series.unitLabel ? `Jednostka: ${series.unitLabel}` : 'Jednostka: nie podano'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{pluralizePolish(summary.validPoints, 'obserwacja', 'obserwacje', 'obserwacji')}</span>
            <span aria-hidden="true">·</span>
            <span className={summary.missingPoints > 0 ? 'text-[#92400E]' : undefined}>
              {pluralizePolish(summary.missingPoints, 'brak danych', 'braki danych', 'braków danych')}
            </span>
            {series.duplicateDatesCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#92400E]">
                  scalono{' '}
                  {pluralizePolish(
                    series.duplicateDatesCount,
                    'powtórzoną datę',
                    'powtórzone daty',
                    'powtórzonych dat',
                  )}
                </span>
              </>
            )}
          </div>

          {series.hasMultipleUnits && (
            <p className="mt-1 text-xs text-[#92400E]">
              Uwaga: dla tego wskaźnika w pliku występują różne jednostki ({series.units.join(', ')}).
            </p>
          )}
        </div>

        {summary.validPoints > 0 && summary.minValue !== null && summary.maxValue !== null && (
          <dl className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#64748B]">
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <dt>Min.</dt>
              <dd className="font-mono text-[13px] font-medium tabular-nums text-[#111827]">
                {formatNumericValue(summary.minValue)}
              </dd>
            </div>
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <dt>Maks.</dt>
              <dd className="font-mono text-[13px] font-medium tabular-nums text-[#111827]">
                {formatNumericValue(summary.maxValue)}
              </dd>
            </div>
            {summary.latestValue !== null && summary.latestDateLabel && (
              <div className="flex items-baseline gap-1.5 whitespace-nowrap">
                <dt>Ostatnia ({summary.latestDateLabel})</dt>
                <dd className="font-mono text-[13px] font-medium tabular-nums text-[#111827]">
                  {formatValueWithUnit(summary.latestValue, series.unitLabel)}
                </dd>
              </div>
            )}
          </dl>
        )}
      </div>

      <div className="mt-5 h-[300px] w-full min-w-0 sm:h-[330px]">
        {points.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-md border border-dashed border-[#CBD5E1] bg-[#F9FAFB] px-6 text-center text-sm text-[#4B5563]">
            Brak rekordów dla tego wskaźnika w wybranym zakresie lat ({rangeText}).
          </div>
        ) : summary.validPoints === 0 ? (
          <div className="flex h-full items-center justify-center rounded-md border border-dashed border-[#CBD5E1] bg-[#F9FAFB] px-6 text-center text-sm text-[#4B5563]">
            W wybranym zakresie lat ({rangeText}) wszystkie wiersze ({points.length}) mają pustą
            wartość — brak danych do narysowania.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={points}
              margin={{ top: 12, right: 20, bottom: 28, left: 16 }}
              accessibilityLayer
            >
              <CartesianGrid vertical={false} stroke="#E8ECF1" />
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
                minTickGap={34}
                label={{
                  value: series.xAxisLabel,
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
                  value: series.yAxisLabel,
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
                  <SeriesTooltip
                    pointByLabel={pointByLabel}
                    fallbackUnit={series.unitLabel}
                    strokeColor={strokeColor}
                  />
                }
              />
              <Line
                type="linear"
                dataKey="value"
                name={series.indicator}
                stroke={strokeColor}
                strokeWidth={2.25}
                connectNulls={false}
                isAnimationActive={false}
                dot={(dotProps) => (
                  <SeriesDot
                    key={`dot-${dotProps.index}`}
                    cx={dotProps.cx}
                    cy={dotProps.cy}
                    value={dotProps.value as number | null | undefined}
                    payload={dotProps.payload as ChartPoint | undefined}
                    showAllDots={showAllDots}
                    strokeColor={strokeColor}
                  />
                )}
                activeDot={{
                  r: 5,
                  fill: strokeColor,
                  stroke: '#FFFFFF',
                  strokeWidth: 2,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </article>
  );
}
