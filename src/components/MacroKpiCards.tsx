import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type {
  LatestIndicatorKpi,
  LatestMiseryKpi,
  PearsonResult,
  PhillipsInterpretation,
} from '../calc/indicators';
import {
  formatOneDecimal,
  formatSignedPP,
  formatTwoDecimals,
  formatYearSpan,
} from '../charts/formatters';
import type { YearRange } from '../types/data';

interface MacroKpiCardsProps {
  inflationKpi: LatestIndicatorKpi;
  unemploymentKpi: LatestIndicatorKpi;
  miseryKpi: LatestMiseryKpi;
  pearson: PearsonResult;
  interpretation: PhillipsInterpretation;
  yearRange: YearRange;
}

function DeltaIndicator({ value, previousDate }: { value: number | null; previousDate: string | null }) {
  if (value === null) {
    return (
      <span className="text-xs text-[#64748B]">
        {previousDate ? `Brak danych za ${previousDate}` : 'Brak porównania r/r'}
      </span>
    );
  }

  const isNeutral = Math.abs(value) < 0.005;
  const isPositive = value > 0 && !isNeutral;

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
        isNeutral ? 'text-[#4B5563]' : isPositive ? 'text-[#B45309]' : 'text-[#15803D]'
      }`}
    >
      {isNeutral ? (
        <Minus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : isPositive ? (
        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span className="font-mono">{formatSignedPP(value)}</span>
      <span className="font-normal text-[#64748B]">
        r/r{previousDate ? ` (vs ${previousDate})` : ''}
      </span>
    </span>
  );
}

export function MacroKpiCards({
  inflationKpi,
  unemploymentKpi,
  miseryKpi,
  pearson,
  interpretation,
  yearRange,
}: MacroKpiCardsProps) {
  const rangeLabel = formatYearSpan(yearRange.fromYear, yearRange.toYear);

  return (
    <section
      aria-label="Kluczowe wskaźniki dla Polski"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* 1. Inflacja HICP — Polska */}
      <div className="rounded-lg border border-[#E2E6EC] bg-white p-5">
        <div className="flex items-baseline justify-between gap-2 text-xs text-[#64748B]">
          <span className="font-medium text-[#374151]">Inflacja HICP · Polska</span>
          <span className="font-mono tabular-nums">
            {inflationKpi.latestDateLabel ?? 'brak'}
          </span>
        </div>

        <div className="mt-3 font-mono text-3xl font-medium tracking-tight tabular-nums text-[#111827]">
          {inflationKpi.latestValue === null
            ? '—'
            : `${formatOneDecimal(inflationKpi.latestValue)}%`}
        </div>

        <div className="mt-2.5">
          <DeltaIndicator
            value={inflationKpi.yoyChangePP}
            previousDate={inflationKpi.previousYearDateLabel}
          />
        </div>

        <div className="mt-3 border-t border-[#EEF1F5] pt-2.5 text-xs tabular-nums text-[#64748B]">
          Strefa euro:{' '}
          <span className="font-mono text-[#374151]">
            {inflationKpi.euroAreaSameMonthValue === null
              ? 'brak danych'
              : `${formatOneDecimal(inflationKpi.euroAreaSameMonthValue)}%`}
          </span>
        </div>
      </div>

      {/* 2. Stopa bezrobocia — Polska */}
      <div className="rounded-lg border border-[#E2E6EC] bg-white p-5">
        <div className="flex items-baseline justify-between gap-2 text-xs text-[#64748B]">
          <span className="font-medium text-[#374151]">Bezrobocie · Polska</span>
          <span className="font-mono tabular-nums">
            {unemploymentKpi.latestDateLabel ?? 'brak'}
          </span>
        </div>

        <div className="mt-3 font-mono text-3xl font-medium tracking-tight tabular-nums text-[#111827]">
          {unemploymentKpi.latestValue === null
            ? '—'
            : `${formatOneDecimal(unemploymentKpi.latestValue)}%`}
        </div>

        <div className="mt-2.5">
          <DeltaIndicator
            value={unemploymentKpi.yoyChangePP}
            previousDate={unemploymentKpi.previousYearDateLabel}
          />
        </div>

        <div className="mt-3 border-t border-[#EEF1F5] pt-2.5 text-xs tabular-nums text-[#64748B]">
          Strefa euro:{' '}
          <span className="font-mono text-[#374151]">
            {unemploymentKpi.euroAreaSameMonthValue === null
              ? 'brak danych'
              : `${formatOneDecimal(unemploymentKpi.euroAreaSameMonthValue)}%`}
          </span>
        </div>
      </div>

      {/* 3. Wskaźnik nędzy — Polska */}
      <div className="rounded-lg border border-[#E2E6EC] bg-white p-5">
        <div className="flex items-baseline justify-between gap-2 text-xs text-[#64748B]">
          <span className="font-medium text-[#374151]">Wskaźnik nędzy · Polska</span>
          <span className="font-mono tabular-nums">{miseryKpi.latestDateLabel ?? 'brak'}</span>
        </div>

        <div className="mt-3 font-mono text-3xl font-medium tracking-tight tabular-nums text-[#111827]">
          {miseryKpi.miseryIndex === null
            ? '—'
            : `${formatOneDecimal(miseryKpi.miseryIndex)} pkt`}
        </div>

        <div className="mt-2.5">
          <DeltaIndicator
            value={miseryKpi.yoyChangePP}
            previousDate={miseryKpi.previousYearDateLabel}
          />
        </div>

        <div className="mt-3 border-t border-[#EEF1F5] pt-2.5 text-xs tabular-nums text-[#64748B]">
          Strefa euro:{' '}
          <span className="font-mono text-[#374151]">
            {miseryKpi.euroAreaSameMonthMisery === null
              ? 'brak danych'
              : `${formatOneDecimal(miseryKpi.euroAreaSameMonthMisery)} pkt`}
          </span>
        </div>
      </div>

      {/* 4. Korelacja Pearsona r — Polska */}
      <div className="rounded-lg border border-[#E2E6EC] bg-white p-5">
        <div className="flex items-baseline justify-between gap-2 text-xs text-[#64748B]">
          <span className="font-medium text-[#374151]">Korelacja Pearsona (r)</span>
          <span className="font-mono tabular-nums">{rangeLabel}</span>
        </div>

        <div className="mt-3 font-mono text-3xl font-medium tracking-tight tabular-nums text-[#111827]">
          {pearson.r === null ? '—' : formatTwoDecimals(pearson.r)}
        </div>

        <div className="mt-2.5 text-xs font-medium text-[#374151]">
          {pearson.r === null
            ? 'Zbyt mało obserwacji'
            : `${interpretation.signLabel} · ${interpretation.strengthLabel}`}
        </div>

        <div className="mt-3 border-t border-[#EEF1F5] pt-2.5 text-xs tabular-nums text-[#64748B]">
          Próba dla Polski:{' '}
          <span className="font-mono text-[#374151]">n = {pearson.n} mies.</span>
        </div>
      </div>
    </section>
  );
}
