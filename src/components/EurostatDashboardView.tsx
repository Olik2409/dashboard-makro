import { useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { computeMacroDashboard } from '../calc/indicators';
import { DualAreaLineChart } from '../charts/DualAreaLineChart';
import { formatEurostatUpdated, formatYearSpan } from '../charts/formatters';
import { PhillipsScatterChart } from '../charts/PhillipsScatterChart';
import type { EurostatSourceInfo, ImportedDataset, YearRange } from '../types/data';
import { CalculationCheckSection } from './CalculationCheckSection';
import { InterpretationPanel } from './InterpretationPanel';
import { MacroKpiCards } from './MacroKpiCards';

interface EurostatDashboardViewProps {
  dataset: ImportedDataset;
  meta: EurostatSourceInfo;
  yearRange: YearRange;
  onResetYearRange: () => void;
}

export function EurostatDashboardView({
  dataset,
  meta,
  yearRange,
  onResetYearRange,
}: EurostatDashboardViewProps) {
  const computed = useMemo(
    () => computeMacroDashboard(dataset.records, yearRange),
    [dataset.records, yearRange],
  );

  const inflationUpdatedLabel = formatEurostatUpdated(meta.inflationUpdated);
  const unemploymentUpdatedLabel = formatEurostatUpdated(meta.unemploymentUpdated);
  const rangeText = formatYearSpan(yearRange.fromYear, yearRange.toYear);

  if (computed.isEmptyRange) {
    return (
      <section
        role="status"
        className="rounded-lg border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center"
      >
        <h2 className="text-base font-semibold text-[#111827]">
          Brak danych w wybranym zakresie ({rangeText})
        </h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#4B5563]">
          Dashboard pobiera z API Eurostatu dane od stycznia 2004 r. (wejście Polski do UE), więc dla
          wybranych lat nie ma obserwacji inflacji HICP ani stopy bezrobocia. Zmień filtr lat lub
          przywróć pełny zakres danych.
        </p>
        <button
          type="button"
          onClick={onResetYearRange}
          className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#1F2937] transition-colors hover:bg-[#F7F8FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Przywróć pełny zakres
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* (1) KPI cards: latest Poland inflation & unemployment + YoY pp change + Misery Index + Pearson r */}
      <MacroKpiCards
        inflationKpi={computed.polandInflationKpi}
        unemploymentKpi={computed.polandUnemploymentKpi}
        miseryKpi={computed.polandMiseryKpi}
        pearson={computed.pearson}
        interpretation={computed.interpretation}
        yearRange={yearRange}
      />

      {/* Dynamic data-driven interpretation */}
      <InterpretationPanel
        interpretation={computed.interpretation}
        pearson={computed.pearson}
        yearRange={yearRange}
      />

      {/* (2) Inflacja HICP, Polska i strefa euro */}
      <DualAreaLineChart
        id="chart-inflation-title"
        title="Inflacja HICP (rok do roku)"
        subtitle="Miesięczna dynamika cen konsumpcyjnych HICP (ogółem, RCH_A) w %, Polska i strefa euro"
        data={computed.inflationSeries}
        unitLabel="%"
        yAxisLabel="Inflacja HICP (%, r/r)"
        yearRange={yearRange}
        sourceLabel={`Źródło: Eurostat (${meta.inflationDatasetCode}), aktualizacja: ${inflationUpdatedLabel}`}
      />

      {/* (3) Stopa bezrobocia, Polska i strefa euro */}
      <DualAreaLineChart
        id="chart-unemployment-title"
        title="Stopa bezrobocia (wyrównana sezonowo)"
        subtitle="Udział bezrobotnych w ludności aktywnej zawodowo (ogółem, SA, PC_ACT) w %, Polska i strefa euro"
        data={computed.unemploymentSeries}
        unitLabel="%"
        yAxisLabel="Stopa bezrobocia (%)"
        yearRange={yearRange}
        sourceLabel={`Źródło: Eurostat (${meta.unemploymentDatasetCode}), aktualizacja: ${unemploymentUpdatedLabel}`}
      />

      {/* (4) Krzywa Phillipsa dla Polski */}
      <PhillipsScatterChart
        points={computed.phillipsPoints}
        pearson={computed.pearson}
        yearRange={yearRange}
        sourceLabel={`Źródło: Eurostat (${meta.inflationDatasetCode}, ${meta.unemploymentDatasetCode})`}
      />

      {/* (5) Wskaźnik nędzy (Misery Index), Polska i strefa euro */}
      <DualAreaLineChart
        id="chart-misery-title"
        title="Wskaźnik nędzy (Misery Index)"
        subtitle="Suma inflacji HICP (r/r, %) oraz wyrównanej sezonowo stopy bezrobocia (%), Polska i strefa euro"
        data={computed.miserySeries}
        unitLabel="pkt"
        yAxisLabel="Wskaźnik nędzy (pkt, suma %)"
        yearRange={yearRange}
        sourceLabel={`Obliczenia własne na podstawie Eurostat (${meta.inflationDatasetCode} + ${meta.unemploymentDatasetCode})`}
        showMiseryBreakdown
      />

      {/* Verification formulas section ('Sprawdź obliczenie') */}
      <CalculationCheckSection data={computed.calculationCheck} />

      {/* Explicit sources & update metadata */}
      <section
        aria-label="Źródła danych i aktualizacje"
        className="rounded-lg border border-[#E2E6EC] bg-white px-5 py-4 text-xs leading-relaxed text-[#4B5563] sm:px-6"
      >
        <h2 className="font-semibold text-[#111827]">Źródła danych i metadane Eurostat</h2>
        <dl className="mt-2.5 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
          <div>
            <dt className="font-medium text-[#374151]">
              Inflacja HICP, zbiór{' '}
              <span className="font-mono text-[#111827]">{meta.inflationDatasetCode}</span>
            </dt>
            <dd className="mt-0.5 tabular-nums text-[#64748B]">
              Jednostka: % (rok do roku, COICOP18 TOTAL) · Obszary: Polska (PL), Strefa euro (EA21)
              · Aktualizacja (pole <span className="font-mono">updated</span>):{' '}
              <span className="font-mono text-[#374151]">{inflationUpdatedLabel}</span>
            </dd>
          </div>
          <div>
            <dt className="font-medium text-[#374151]">
              Stopa bezrobocia, zbiór{' '}
              <span className="font-mono text-[#111827]">{meta.unemploymentDatasetCode}</span>
            </dt>
            <dd className="mt-0.5 tabular-nums text-[#64748B]">
              Jednostka: % ludności aktywnej zawodowo (SA, TOTAL) · Obszary: Polska (PL), Strefa
              euro (EA21) · Aktualizacja (pole <span className="font-mono">updated</span>):{' '}
              <span className="font-mono text-[#374151]">{unemploymentUpdatedLabel}</span>
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
