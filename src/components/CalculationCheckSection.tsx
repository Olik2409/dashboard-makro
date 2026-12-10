import type { CalculationCheckData } from '../calc/indicators';
import {
  formatOneDecimal,
  formatSignedPP,
  formatTwoDecimals,
} from '../charts/formatters';

interface CalculationCheckSectionProps {
  data: CalculationCheckData;
}

function fmt(value: number | null, digits = 1): string {
  if (value === null) {
    return 'brak danych';
  }
  return digits === 1 ? formatOneDecimal(value) : formatTwoDecimals(value);
}

export function CalculationCheckSection({ data }: CalculationCheckSectionProps) {
  const { inflationYoY, unemploymentYoY, miseryIndex, pearson } = data;

  return (
    <section
      aria-labelledby="calc-check-heading"
      className="rounded-lg border border-[#E2E6EC] bg-white p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <div>
          <h2
            id="calc-check-heading"
            className="text-lg font-semibold tracking-tight text-[#111827]"
          >
            Sprawdź obliczenie
          </h2>
          <p className="mt-1 text-[13px] text-[#64748B]">
            Wzory i podstawione liczby dla ostatniego dostępnego miesiąca w wybranym zakresie (
            <span className="font-mono tabular-nums text-[#374151]">{data.rangeLabel}</span>)
          </p>
        </div>

        {data.latestCommonDateLabel && (
          <span className="text-xs tabular-nums text-[#64748B]">
            Ostatni wspólny miesiąc PL:{' '}
            <span className="font-mono font-medium text-[#111827]">
              {data.latestCommonDateLabel}
            </span>
          </span>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-5 border-t border-[#EEF1F5] pt-5 md:grid-cols-2">
        {/* 1. Zmiana r/r inflacji w pp */}
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold text-[#111827]">
            1. Zmiana r/r inflacji HICP w Polsce (pp)
          </h3>
          <p className="font-mono text-xs text-[#64748B]">
            Δ r/r = Inflacja(t) − Inflacja(t − 12 mies.)
          </p>
          {inflationYoY.dateLabel &&
          inflationYoY.currentValue !== null &&
          inflationYoY.previousYearValue !== null &&
          inflationYoY.changePP !== null ? (
            <p className="font-mono text-[13px] tabular-nums text-[#111827]">
              <span className="text-[#4B5563]">[{inflationYoY.dateLabel}]</span>{' '}
              {fmt(inflationYoY.currentValue)}% −{' '}
              <span className="text-[#4B5563]">[{inflationYoY.previousYearDateLabel}]</span>{' '}
              {fmt(inflationYoY.previousYearValue)}% ={' '}
              <span className="font-semibold text-[#1E40AF]">
                {formatSignedPP(inflationYoY.changePP)}
              </span>
            </p>
          ) : (
            <p className="text-xs text-[#64748B]">
              {inflationYoY.dateLabel
                ? `Dla miesiąca ${inflationYoY.dateLabel} brak pełnej pary z rokiem poprzednim (${inflationYoY.previousYearDateLabel ?? 'brak'}).`
                : 'Brak obserwacji inflacji HICP w wybranym zakresie.'}
            </p>
          )}
        </div>

        {/* 2. Zmiana r/r bezrobocia w pp */}
        <div className="space-y-1.5">
          <h3 className="text-sm font-semibold text-[#111827]">
            2. Zmiana r/r stopy bezrobocia w Polsce (pp)
          </h3>
          <p className="font-mono text-xs text-[#64748B]">
            Δ r/r = Bezrobocie(t) − Bezrobocie(t − 12 mies.)
          </p>
          {unemploymentYoY.dateLabel &&
          unemploymentYoY.currentValue !== null &&
          unemploymentYoY.previousYearValue !== null &&
          unemploymentYoY.changePP !== null ? (
            <p className="font-mono text-[13px] tabular-nums text-[#111827]">
              <span className="text-[#4B5563]">[{unemploymentYoY.dateLabel}]</span>{' '}
              {fmt(unemploymentYoY.currentValue)}% −{' '}
              <span className="text-[#4B5563]">[{unemploymentYoY.previousYearDateLabel}]</span>{' '}
              {fmt(unemploymentYoY.previousYearValue)}% ={' '}
              <span className="font-semibold text-[#1E40AF]">
                {formatSignedPP(unemploymentYoY.changePP)}
              </span>
            </p>
          ) : (
            <p className="text-xs text-[#64748B]">
              {unemploymentYoY.dateLabel
                ? `Dla miesiąca ${unemploymentYoY.dateLabel} brak pełnej pary z rokiem poprzednim (${unemploymentYoY.previousYearDateLabel ?? 'brak'}).`
                : 'Brak obserwacji stopy bezrobocia w wybranym zakresie.'}
            </p>
          )}
        </div>

        {/* 3. Wskaźnik nędzy (Misery Index) */}
        <div className="space-y-1.5 border-t border-[#EEF1F5] pt-4">
          <h3 className="text-sm font-semibold text-[#111827]">
            3. Wskaźnik nędzy (Misery Index)
          </h3>
          <p className="font-mono text-xs text-[#64748B]">
            MI(t) = Inflacja HICP(t) + Stopa bezrobocia(t)
          </p>
          {miseryIndex.dateLabel &&
          miseryIndex.inflationValue !== null &&
          miseryIndex.unemploymentValue !== null &&
          miseryIndex.result !== null ? (
            <div className="space-y-1 font-mono text-[13px] tabular-nums text-[#111827]">
              <p>
                <span className="text-[#4B5563]">Polska [{miseryIndex.dateLabel}]:</span>{' '}
                {fmt(miseryIndex.inflationValue)}% + {fmt(miseryIndex.unemploymentValue)}% ={' '}
                <span className="font-semibold text-[#1E40AF]">
                  {fmt(miseryIndex.result)} pkt
                </span>
              </p>
              {miseryIndex.euroInflationValue !== null &&
                miseryIndex.euroUnemploymentValue !== null &&
                miseryIndex.euroResult !== null && (
                  <p className="text-xs text-[#4B5563]">
                    Strefa euro [{miseryIndex.euroDateLabel}]:{' '}
                    {fmt(miseryIndex.euroInflationValue)}% +{' '}
                    {fmt(miseryIndex.euroUnemploymentValue)}% ={' '}
                    <span className="font-medium text-[#111827]">
                      {fmt(miseryIndex.euroResult)} pkt
                    </span>
                  </p>
                )}
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">
              Brak miesiąca z jednoczesnym odczytem inflacji i bezrobocia w wybranym zakresie.
            </p>
          )}
        </div>

        {/* 4. Współczynnik korelacji Pearsona */}
        <div className="space-y-1.5 border-t border-[#EEF1F5] pt-4">
          <h3 className="text-sm font-semibold text-[#111827]">
            4. Korelacja Pearsona (Polska, {data.rangeLabel})
          </h3>
          <p className="font-mono text-xs text-[#64748B]">
            r = Σ[(xᵢ − x̄)(yᵢ − ȳ)] / √[Σ(xᵢ − x̄)² · Σ(yᵢ − ȳ)²]
          </p>
          {pearson.r !== null &&
          pearson.meanX !== null &&
          pearson.meanY !== null &&
          pearson.numerator !== null &&
          pearson.denominator !== null ? (
            <div className="space-y-1 font-mono text-[13px] tabular-nums text-[#111827]">
              <p>
                r = {fmt(pearson.numerator, 2)} / {fmt(pearson.denominator, 2)} ={' '}
                <span className="font-semibold text-[#1E40AF]">{fmt(pearson.r, 2)}</span>
              </p>
              <p className="text-xs text-[#4B5563]">
                n = {pearson.n} mies. · x̄ (bezrobocie) = {fmt(pearson.meanX, 2)}% · ȳ (inflacja) ={' '}
                {fmt(pearson.meanY, 2)}%
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#64748B]">
              Wymagane co najmniej 2 wspólne miesiące o niezerowej zmienności (obecnie n ={' '}
              {pearson.n}).
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
