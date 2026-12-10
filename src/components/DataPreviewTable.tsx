import { useMemo, useState } from 'react';
import type { DataRecord, YearRange } from '../types/data';
import {
  formatNumericValue,
  formatYearSpan,
  pluralizePolish,
} from '../charts/formatters';

const PAGE_SIZE = 200;

interface DataPreviewTableProps {
  records: DataRecord[];
  indicators: string[];
  areas?: string[];
  yearRange: YearRange;
}

export function DataPreviewTable({
  records,
  indicators,
  areas = [],
  yearRange,
}: DataPreviewTableProps) {
  const [indicatorFilter, setIndicatorFilter] = useState<string>('ALL');
  const [areaFilter, setAreaFilter] = useState<string>('ALL');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const hasAreas = areas.length > 0;

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      if (indicatorFilter !== 'ALL' && record.indicator !== indicatorFilter) {
        return false;
      }
      if (hasAreas && areaFilter !== 'ALL' && record.area !== areaFilter) {
        return false;
      }
      if (onlyMissing && record.value !== null) {
        return false;
      }
      return true;
    });
  }, [records, indicatorFilter, hasAreas, areaFilter, onlyMissing]);

  const displayedRecords = filteredRecords.slice(0, visibleLimit);
  const hasMore = filteredRecords.length > visibleLimit;

  return (
    <section
      aria-label="Uporządkowana tabela danych"
      className="overflow-hidden rounded-lg border border-[#E2E6EC] bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E6EC] px-5 py-4 sm:px-6">
        <div className="text-[13px] tabular-nums text-[#64748B]">
          <span className="font-medium text-[#111827]">
            {pluralizePolish(filteredRecords.length, 'wiersz', 'wiersze', 'wierszy')}
          </span>
          <span aria-hidden="true" className="mx-2">
            ·
          </span>
          <span>
            zakres{' '}
            <span className="font-mono">
              {formatYearSpan(yearRange.fromYear, yearRange.toYear)}
            </span>
          </span>
          <span aria-hidden="true" className="mx-2">
            ·
          </span>
          <span>posortowano według daty</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label
              htmlFor="table-indicator-filter"
              className="text-xs font-medium text-[#4B5563] whitespace-nowrap"
            >
              Wskaźnik
            </label>
            <select
              id="table-indicator-filter"
              value={indicatorFilter}
              onChange={(event) => {
                setIndicatorFilter(event.target.value);
                setVisibleLimit(PAGE_SIZE);
              }}
              className="min-h-[40px] max-w-[260px] truncate rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#111827] hover:border-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
            >
              <option value="ALL">Wszystkie ({indicators.length})</option>
              {indicators.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {hasAreas && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="table-area-filter"
                className="text-xs font-medium text-[#4B5563] whitespace-nowrap"
              >
                Obszar
              </label>
              <select
                id="table-area-filter"
                value={areaFilter}
                onChange={(event) => {
                  setAreaFilter(event.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
                className="min-h-[40px] max-w-[200px] truncate rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm text-[#111827] hover:border-[#94A3B8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF]"
              >
                <option value="ALL">Wszystkie ({areas.length})</option>
                {areas.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-xs font-medium text-[#374151] whitespace-nowrap select-none">
            <input
              type="checkbox"
              checked={onlyMissing}
              onChange={(event) => {
                setOnlyMissing(event.target.checked);
                setVisibleLimit(PAGE_SIZE);
              }}
              className="h-4 w-4 rounded border-[#CBD5E1] accent-[#1E40AF]"
            />
            Tylko braki danych
          </label>
        </div>
      </div>

      {filteredRecords.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-[#4B5563]">
          Brak wierszy spełniających wybrane kryteria filtrowania.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EC] bg-[#F9FAFB] text-xs text-[#4B5563]">
                <th scope="col" className="w-20 py-2.5 pl-5 pr-4 font-mono font-medium sm:pl-6">
                  Wiersz
                </th>
                <th scope="col" className="py-2.5 pr-6 font-mono font-medium">
                  data
                </th>
                {hasAreas && (
                  <th scope="col" className="py-2.5 pr-6 font-mono font-medium">
                    obszar
                  </th>
                )}
                <th scope="col" className="py-2.5 pr-6 font-mono font-medium">
                  wskaznik
                </th>
                <th scope="col" className="py-2.5 pr-6 text-right font-mono font-medium">
                  wartosc
                </th>
                <th
                  scope="col"
                  className="py-2.5 pl-2 pr-5 text-right font-mono font-medium sm:pr-6"
                >
                  jednostka
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F5]">
              {displayedRecords.map((record) => (
                <tr
                  key={`${record.rowNumber}-${record.date.label}-${record.indicator}-${record.area ?? ''}`}
                  className="transition-colors hover:bg-[#F7F8FA]"
                >
                  <td className="py-2.5 pl-5 pr-4 font-mono text-xs tabular-nums text-[#64748B] sm:pl-6">
                    {record.rowNumber}
                  </td>
                  <td className="py-2.5 pr-6 font-mono text-[13px] tabular-nums text-[#111827] whitespace-nowrap">
                    {record.date.label}
                  </td>
                  {hasAreas && (
                    <td className="py-2.5 pr-6 text-[#374151] whitespace-nowrap">
                      {record.area || '-'}
                    </td>
                  )}
                  <td className="py-2.5 pr-6 text-[#1F2937]">{record.indicator}</td>
                  <td className="py-2.5 pr-6 text-right font-mono text-[13px] tabular-nums whitespace-nowrap">
                    {record.value === null ? (
                      <span className="font-sans text-xs italic text-[#92400E]">brak danych</span>
                    ) : (
                      <span className="text-[#111827]">{formatNumericValue(record.value)}</span>
                    )}
                  </td>
                  <td className="py-2.5 pl-2 pr-5 text-right font-mono text-[13px] text-[#4B5563] whitespace-nowrap sm:pr-6">
                    {record.unit || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {hasMore && (
        <div className="border-t border-[#E2E6EC] px-5 py-3.5 text-center">
          <button
            type="button"
            onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
            className="min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#1F2937] transition-colors hover:bg-[#F7F8FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] whitespace-nowrap"
          >
            Pokaż kolejne wiersze (wyświetlono {displayedRecords.length} z {filteredRecords.length})
          </button>
        </div>
      )}
    </section>
  );
}
