import { RotateCcw } from 'lucide-react';
import type { YearRange } from '../types/data';
import { formatYearSpan, pluralizePolish } from './formatters';

interface YearRangeFilterProps {
  years: number[];
  range: YearRange;
  onChange: (nextRange: YearRange) => void;
  /** Zakres domyslny (przycisk resetu). Gdy brak, uzywany jest pelny zakres lat z listy. */
  defaultRange?: YearRange;
  allIndicators: string[];
  selectedIndicators: string[];
  onIndicatorChange: (slotIndex: number, indicator: string) => void;
}

export function YearRangeFilter({
  years,
  range,
  onChange,
  defaultRange,
  allIndicators,
  selectedIndicators,
  onIndicatorChange,
}: YearRangeFilterProps) {
  if (years.length === 0) {
    return null;
  }

  const minYear = years[0];
  const maxYear = years[years.length - 1];
  const span = maxYear - minYear;
  const hasMultipleYears = years.length > 1 && span > 0;
  const resetRange = defaultRange ?? { fromYear: minYear, toYear: maxYear };
  const isFiltered = range.fromYear !== resetRange.fromYear || range.toYear !== resetRange.toYear;

  const startPct = hasMultipleYears ? ((range.fromYear - minYear) / span) * 100 : 0;
  const endPct = hasMultipleYears ? ((range.toYear - minYear) / span) * 100 : 100;
  const selectedYearCount = years.filter(
    (year) => year >= range.fromYear && year <= range.toYear,
  ).length;

  const handleFromChange = (nextFrom: number) => {
    const clamped = Math.max(minYear, Math.min(maxYear, nextFrom));
    onChange({
      fromYear: clamped,
      toYear: clamped > range.toYear ? clamped : range.toYear,
    });
  };

  const handleToChange = (nextTo: number) => {
    const clamped = Math.max(minYear, Math.min(maxYear, nextTo));
    onChange({
      fromYear: clamped < range.fromYear ? clamped : range.fromYear,
      toYear: clamped,
    });
  };

  const handleReset = () => {
    onChange(resetRange);
  };

  const showIndicatorPickers = allIndicators.length > 2;

  return (
    <section
      aria-label="Wspólny filtr lat"
      className="rounded-lg border border-[#E2E6EC] bg-white px-5 py-4 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-3 min-w-[260px]">
          <span className="text-sm font-semibold text-[#111827] whitespace-nowrap shrink-0">
            Filtr lat
          </span>

          {hasMultipleYears ? (
            <>
              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="year-from-select"
                  className="text-xs font-medium text-[#4B5563] whitespace-nowrap"
                >
                  Od
                </label>
                <select
                  id="year-from-select"
                  value={range.fromYear}
                  onChange={(event) => handleFromChange(Number(event.target.value))}
                  className="min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-[#111827] transition-colors hover:border-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative flex h-10 flex-1 min-w-[140px] max-w-[320px] items-center">
                <svg
                  className="pointer-events-none h-1 w-full overflow-visible"
                  aria-hidden="true"
                >
                  <rect x="0%" y="0" width="100%" height="4" rx="2" fill="#E2E6EC" />
                  <rect
                    x={`${startPct}%`}
                    y="0"
                    width={`${Math.max(endPct - startPct, 0)}%`}
                    height="4"
                    rx="2"
                    fill="#1E40AF"
                  />
                </svg>
                <input
                  type="range"
                  aria-label="Rok początkowy"
                  min={minYear}
                  max={maxYear}
                  step={1}
                  value={range.fromYear}
                  onChange={(event) => handleFromChange(Number(event.target.value))}
                  className={`year-range-input absolute inset-x-0 h-10 w-full ${
                    range.fromYear === maxYear ? 'z-20' : 'z-10'
                  }`}
                />
                <input
                  type="range"
                  aria-label="Rok końcowy"
                  min={minYear}
                  max={maxYear}
                  step={1}
                  value={range.toYear}
                  onChange={(event) => handleToChange(Number(event.target.value))}
                  className="year-range-input absolute inset-x-0 z-10 h-10 w-full"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="year-to-select"
                  className="text-xs font-medium text-[#4B5563] whitespace-nowrap"
                >
                  Do
                </label>
                <select
                  id="year-to-select"
                  value={range.toYear}
                  onChange={(event) => handleToChange(Number(event.target.value))}
                  className="min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono text-sm tabular-nums text-[#111827] transition-colors hover:border-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <span className="font-mono text-sm tabular-nums text-[#374151]">
              {minYear} (jedyny rok w pliku)
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span className="text-[13px] tabular-nums text-[#64748B] whitespace-nowrap">
            <span className="font-mono text-[#374151]">
              {formatYearSpan(range.fromYear, range.toYear)}
            </span>
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            {pluralizePolish(selectedYearCount, 'rok', 'lata', 'lat')}
          </span>

          {hasMultipleYears && (
            <button
              type="button"
              onClick={handleReset}
              disabled={!isFiltered}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#1F2937] transition-colors hover:bg-[#F7F8FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Resetuj zakres
            </button>
          )}
        </div>
      </div>

      {showIndicatorPickers && (
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#E8ECF1] pt-4">
          <span className="text-xs font-medium text-[#4B5563] whitespace-nowrap shrink-0">
            Wybrane wskaźniki ({allIndicators.length} w pliku)
          </span>
          <div className="flex flex-1 flex-wrap items-center gap-4 min-w-[240px]">
            {[0, 1].map((slotIndex) => (
              <div key={slotIndex} className="flex items-center gap-2 min-w-0">
                <label
                  htmlFor={`indicator-slot-${slotIndex}`}
                  className="text-xs text-[#64748B] whitespace-nowrap shrink-0"
                >
                  Wykres {slotIndex + 1}
                </label>
                <select
                  id={`indicator-slot-${slotIndex}`}
                  value={selectedIndicators[slotIndex] ?? ''}
                  onChange={(event) => onIndicatorChange(slotIndex, event.target.value)}
                  className="min-h-[40px] max-w-[280px] truncate rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#111827] transition-colors hover:border-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
                >
                  {allIndicators.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
