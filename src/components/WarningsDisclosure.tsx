import { useState } from 'react';
import { AlertTriangle, ChevronDown } from 'lucide-react';
import type { ImportWarning } from '../types/data';
import { pluralizePolish } from '../charts/formatters';

const INITIAL_VISIBLE_WARNINGS = 20;

interface WarningsDisclosureProps {
  warnings: ImportWarning[];
}

export function WarningsDisclosure({ warnings }: WarningsDisclosureProps) {
  const [expanded, setExpanded] = useState(false);
  const [showAll, setShowAll] = useState(false);

  if (warnings.length === 0) {
    return null;
  }

  const visibleWarnings = showAll
    ? warnings
    : warnings.slice(0, INITIAL_VISIBLE_WARNINGS);

  return (
    <section
      aria-label="Uwagi z importu"
      className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex min-h-[44px] w-full items-center justify-between gap-4 px-5 py-3 text-left text-sm text-[#92400E] transition-colors hover:bg-[#FEF3C7]/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#92400E]"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" aria-hidden="true" />
          <span className="font-medium">
            Podczas odczytu zgłoszono{' '}
            {pluralizePolish(warnings.length, 'uwagę', 'uwagi', 'uwag')}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#B45309] transition-transform duration-150 ${
            expanded ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {expanded && (
        <div className="border-t border-[#FDE68A] px-5 py-3.5">
          <ul className="divide-y divide-[#FDE68A]/70 text-[13px] text-[#78350F]">
            {visibleWarnings.map((warning, index) => (
              <li key={`${warning.rowNumber}-${index}`} className="py-2 first:pt-0 last:pb-0 tabular-nums">
                <span className="font-mono text-xs font-medium text-[#92400E]">
                  Wiersz {warning.rowNumber}
                </span>
                <span aria-hidden="true" className="mx-2 text-[#D97706]">
                  ·
                </span>
                <span>{warning.message}</span>
              </li>
            ))}
          </ul>

          {warnings.length > INITIAL_VISIBLE_WARNINGS && !showAll && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="mt-3 text-xs font-medium text-[#92400E] underline underline-offset-4 hover:text-[#78350F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#92400E]"
            >
              Pokaż wszystkie uwagi ({warnings.length})
            </button>
          )}
        </div>
      )}
    </section>
  );
}
