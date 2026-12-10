import { useMemo } from 'react';
import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PearsonResult, PhillipsPoint } from '../calc/indicators';
import type { YearRange } from '../types/data';
import { computeYAxisDomain } from './chartData';
import {
  formatAxisTick,
  formatOneDecimal,
  formatTwoDecimals,
  formatYearSpan,
  pluralizePolish,
} from './formatters';

interface PhillipsScatterChartProps {
  points: readonly PhillipsPoint[];
  pearson: PearsonResult;
  yearRange: YearRange;
  sourceLabel: string;
}

// Perceptually ordered 5-stop year color ramp: early years (deep indigo) -> mid (teal) -> recent (amber/crimson)
const YEAR_RAMP_STOPS: ReadonlyArray<readonly [number, number, number]> = [
  [30, 58, 138], // #1E3A8A
  [2, 132, 199], // #0284C7
  [13, 148, 136], // #0D9488
  [217, 119, 6], // #D97706
  [190, 18, 60], // #BE123C
];

function interpolateYearColor(year: number, minYear: number, maxYear: number): string {
  const span = maxYear - minYear;
  const t = span <= 0 ? 0.5 : Math.max(0, Math.min(1, (year - minYear) / span));
  const scaled = t * (YEAR_RAMP_STOPS.length - 1);
  const lowIndex = Math.floor(scaled);
  const highIndex = Math.min(YEAR_RAMP_STOPS.length - 1, lowIndex + 1);
  const frac = scaled - lowIndex;

  const [r1, g1, b1] = YEAR_RAMP_STOPS[lowIndex];
  const [r2, g2, b2] = YEAR_RAMP_STOPS[highIndex];

  const r = Math.round(r1 + (r2 - r1) * frac);
  const g = Math.round(g1 + (g2 - g1) * frac);
  const b = Math.round(b1 + (b2 - b1) * frac);
  return `rgb(${r}, ${g}, ${b})`;
}

interface EnrichedPhillipsPoint extends PhillipsPoint {
  color: string;
  isStart: boolean;
  isEnd: boolean;
}

interface PhillipsTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: EnrichedPhillipsPoint }>;
}

function PhillipsTooltip({ active, payload }: PhillipsTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }
  const point = payload[0]?.payload;
  if (!point) {
    return null;
  }

  return (
    <div className="min-w-[215px] rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 shadow-sm">
      <div className="flex items-center gap-2">
        <svg className="h-2.5 w-2.5 shrink-0" viewBox="0 0 10 10" aria-hidden="true">
          <circle cx="5" cy="5" r="4" fill={point.color} />
        </svg>
        <span className="font-mono text-xs font-medium tabular-nums text-[#111827]">
          {point.dateLabel}
        </span>
        {point.isStart && <span className="text-[11px] text-[#64748B]">· początek zakresu</span>}
        {point.isEnd && <span className="text-[11px] text-[#64748B]">· ostatni miesiąc</span>}
      </div>

      <dl className="mt-2 space-y-1 text-[13px]">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-[#4B5563]">Stopa bezrobocia (X)</dt>
          <dd className="font-mono font-medium tabular-nums text-[#111827]">
            {formatOneDecimal(point.unemployment)}%
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-[#4B5563]">Inflacja HICP (Y)</dt>
          <dd className="font-mono font-medium tabular-nums text-[#111827]">
            {formatOneDecimal(point.inflation)}%
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-[#EEF1F5] pt-1">
          <dt className="text-[#4B5563]">Wskaźnik nędzy</dt>
          <dd className="font-mono font-medium tabular-nums text-[#111827]">
            {formatOneDecimal(point.miseryIndex)} pkt
          </dd>
        </div>
      </dl>
    </div>
  );
}

interface CustomPointShapeProps {
  cx?: number;
  cy?: number;
  payload?: EnrichedPhillipsPoint;
}

function PhillipsPointShape({ cx, cy, payload }: CustomPointShapeProps) {
  if (
    typeof cx !== 'number' ||
    typeof cy !== 'number' ||
    Number.isNaN(cx) ||
    Number.isNaN(cy) ||
    !payload
  ) {
    return null;
  }

  const isEndpoint = payload.isStart || payload.isEnd;

  return (
    <g>
      {isEndpoint && (
        <circle
          cx={cx}
          cy={cy}
          r={7}
          fill={payload.color}
          fillOpacity={0.18}
          stroke={payload.color}
          strokeWidth={1.25}
        />
      )}
      <circle
        cx={cx}
        cy={cy}
        r={isEndpoint ? 4.5 : 3.4}
        fill={payload.color}
        stroke="#FFFFFF"
        strokeWidth={isEndpoint ? 1.5 : 0.9}
      />
    </g>
  );
}

export function PhillipsScatterChart({
  points,
  pearson,
  yearRange,
  sourceLabel,
}: PhillipsScatterChartProps) {
  const { enrichedPoints, minYear, maxYear, xDomain, yDomain, crossesZeroY } = useMemo(() => {
    if (points.length === 0) {
      return {
        enrichedPoints: [] as EnrichedPhillipsPoint[],
        minYear: yearRange.fromYear,
        maxYear: yearRange.toYear,
        xDomain: ['auto', 'auto'] as ['auto', 'auto'],
        yDomain: ['auto', 'auto'] as ['auto', 'auto'],
        crossesZeroY: false,
      };
    }

    let minY = points[0].year;
    let maxY = points[0].year;
    let minUnemp = points[0].unemployment;
    let maxUnemp = points[0].unemployment;
    let minInf = points[0].inflation;
    let maxInf = points[0].inflation;

    for (const p of points) {
      if (p.year < minY) minY = p.year;
      if (p.year > maxY) maxY = p.year;
      if (p.unemployment < minUnemp) minUnemp = p.unemployment;
      if (p.unemployment > maxUnemp) maxUnemp = p.unemployment;
      if (p.inflation < minInf) minInf = p.inflation;
      if (p.inflation > maxInf) maxInf = p.inflation;
    }

    const enriched: EnrichedPhillipsPoint[] = points.map((p, index) => ({
      ...p,
      color: interpolateYearColor(p.year, minY, maxY),
      isStart: index === 0,
      isEnd: index === points.length - 1,
    }));

    return {
      enrichedPoints: enriched,
      minYear: minY,
      maxYear: maxY,
      xDomain: computeYAxisDomain(minUnemp, maxUnemp),
      yDomain: computeYAxisDomain(minInf, maxInf),
      crossesZeroY: minInf < 0 && maxInf > 0,
    };
  }, [points, yearRange.fromYear, yearRange.toYear]);

  const midYear = Math.round((minYear + maxYear) / 2);
  const firstPoint = enrichedPoints[0];
  const lastPoint = enrichedPoints[enrichedPoints.length - 1];
  const rangeText = formatYearSpan(yearRange.fromYear, yearRange.toYear);

  return (
    <article
      aria-labelledby="chart-phillips-title"
      className="rounded-lg border border-[#E2E6EC] bg-white p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2
            id="chart-phillips-title"
            className="text-lg font-semibold tracking-tight text-[#111827] sm:text-[19px]"
          >
            Krzywa Phillipsa dla Polski
          </h2>
          <p className="mt-1 text-[13px] text-[#64748B]">
            Zależność między stopą bezrobocia (oś X) a inflacją HICP (oś Y); punkty połączone
            chronologicznie i pokolorowane według roku
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#4B5563]">
          <div className="tabular-nums whitespace-nowrap">
            <span>Korelacja Pearsona: </span>
            <span className="font-mono font-medium text-[#111827]">
              {pearson.r === null ? 'brak danych' : `r = ${formatTwoDecimals(pearson.r)}`}
            </span>
            <span aria-hidden="true" className="mx-1.5 text-[#94A3B8]">
              ·
            </span>
            <span className="font-mono">n = {pearson.n}</span>
          </div>

          {enrichedPoints.length > 0 && (
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="font-mono text-[11px] tabular-nums text-[#4B5563]">{minYear}</span>
              <svg
                className="h-2.5 w-28 shrink-0 rounded-sm"
                viewBox="0 0 112 10"
                role="img"
                aria-label={`Skala kolorów lat od ${minYear} do ${maxYear}`}
              >
                <defs>
                  <linearGradient id="phillips-year-ramp" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#1E3A8A" />
                    <stop offset="25%" stopColor="#0284C7" />
                    <stop offset="50%" stopColor="#0D9488" />
                    <stop offset="75%" stopColor="#D97706" />
                    <stop offset="100%" stopColor="#BE123C" />
                  </linearGradient>
                </defs>
                <rect x="0" y="0" width="112" height="10" rx="2" fill="url(#phillips-year-ramp)" />
              </svg>
              <span className="font-mono text-[11px] tabular-nums text-[#4B5563]">
                {maxYear === minYear ? '' : maxYear}
              </span>
              {maxYear - minYear >= 4 && (
                <span className="sr-only">środek skali: {midYear}</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 h-[360px] w-full min-w-0 sm:h-[400px]">
        {enrichedPoints.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-md border border-dashed border-[#CBD5E1] bg-[#F9FAFB] px-6 text-center text-sm text-[#4B5563]">
            Brak wspólnych miesięcy z danymi o inflacji i bezrobociu dla Polski w zakresie (
            {rangeText}).
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart
              margin={{ top: 14, right: 24, bottom: 32, left: 16 }}
              accessibilityLayer
            >
              <CartesianGrid stroke="#EEF1F5" />
              {crossesZeroY && (
                <ReferenceLine y={0} stroke="#94A3B8" strokeWidth={1} strokeDasharray="3 3" />
              )}
              <XAxis
                type="number"
                dataKey="unemployment"
                name="Stopa bezrobocia"
                unit="%"
                domain={xDomain}
                stroke="#CBD5E1"
                tickLine={{ stroke: '#CBD5E1' }}
                tickFormatter={formatAxisTick}
                tick={{
                  fill: '#4B5563',
                  fontSize: 11.5,
                  fontFamily: 'IBM Plex Mono, ui-monospace, monospace',
                }}
                tickMargin={8}
                label={{
                  value: 'Stopa bezrobocia w Polsce (%)',
                  position: 'insideBottom',
                  offset: -20,
                  fill: '#374151',
                  fontSize: 12.5,
                  fontWeight: 500,
                }}
              />
              <YAxis
                type="number"
                dataKey="inflation"
                name="Inflacja HICP"
                unit="%"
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
                  value: 'Inflacja HICP w Polsce (%)',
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
                content={<PhillipsTooltip />}
              />
              <Scatter
                name="Polska (chronologicznie)"
                data={enrichedPoints}
                line={{ stroke: '#94A3B8', strokeWidth: 1.25, strokeOpacity: 0.65 }}
                lineType="joint"
                isAnimationActive={false}
                shape={<PhillipsPointShape />}
              />
            </ScatterChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#EEF1F5] pt-3 text-xs tabular-nums text-[#64748B]">
        <span>{sourceLabel}</span>
        {firstPoint && lastPoint && (
          <span>
            Ścieżka chronologiczna:{' '}
            <span className="font-mono text-[#111827]">{firstPoint.dateLabel}</span>
            {' → '}
            <span className="font-mono text-[#111827]">{lastPoint.dateLabel}</span>
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            {pluralizePolish(enrichedPoints.length, 'miesiąc', 'miesiące', 'miesięcy')}
          </span>
        )}
      </div>
    </article>
  );
}
