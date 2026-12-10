import type { PearsonResult, PhillipsInterpretation } from '../calc/indicators';
import { formatTwoDecimals, formatYearSpan } from '../charts/formatters';
import type { YearRange } from '../types/data';

interface InterpretationPanelProps {
  interpretation: PhillipsInterpretation;
  pearson: PearsonResult;
  yearRange: YearRange;
}

export function InterpretationPanel({
  interpretation,
  pearson,
  yearRange,
}: InterpretationPanelProps) {
  const rangeText = formatYearSpan(yearRange.fromYear, yearRange.toYear);

  return (
    <section
      aria-labelledby="interpretation-heading"
      className="rounded-lg border border-[#E2E6EC] bg-white p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2
          id="interpretation-heading"
          className="text-lg font-semibold tracking-tight text-[#111827]"
        >
          Interpretacja wyników ({rangeText})
        </h2>
        <div className="text-xs tabular-nums text-[#64748B]">
          <span>Znak: </span>
          <span className="font-medium text-[#111827]">{interpretation.signLabel}</span>
          <span aria-hidden="true" className="mx-1.5">
            ·
          </span>
          <span>Siła: </span>
          <span className="font-medium text-[#111827]">{interpretation.strengthLabel}</span>
          {pearson.r !== null && (
            <>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span className="font-mono text-[#111827]">r = {formatTwoDecimals(pearson.r)}</span>
            </>
          )}
        </div>
      </div>

      <p className="mt-3 text-[15px] font-medium text-[#111827]">{interpretation.headline}</p>
      <p className="mt-2 max-w-[78ch] text-sm leading-relaxed text-[#374151]">
        {interpretation.summary}
      </p>

      {interpretation.comparisonNote && (
        <p className="mt-3 max-w-[78ch] border-t border-[#EEF1F5] pt-3 text-[13px] leading-relaxed text-[#4B5563]">
          {interpretation.comparisonNote}
        </p>
      )}
    </section>
  );
}
