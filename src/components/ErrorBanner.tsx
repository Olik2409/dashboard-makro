import { AlertCircle, X } from 'lucide-react';
import { REQUIRED_COLUMNS, type ImportError } from '../types/data';

interface ErrorBannerProps {
  error: ImportError;
  onSelectAnotherFile: () => void;
  onDismiss?: () => void;
}

export function ErrorBanner({ error, onSelectAnotherFile, onDismiss }: ErrorBannerProps) {
  const hasColumnDetails =
    error.code === 'MISSING_COLUMNS' &&
    error.missingColumns &&
    error.missingColumns.length > 0;

  return (
    <div
      role="alert"
      className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-5 text-[#7F1D1D] sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#991B1B]">{error.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#7F1D1D]">{error.message}</p>

            {hasColumnDetails && (
              <dl className="mt-4 space-y-1.5 border-t border-[#FECACA] pt-3.5 text-[13px]">
                <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                  <dt className="font-medium text-[#991B1B]">Brakuje:</dt>
                  <dd className="font-mono text-[#991B1B]">
                    {error.missingColumns?.join(', ')}
                  </dd>
                </div>
                <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                  <dt className="font-medium text-[#7F1D1D]">Wymagane nagłówki:</dt>
                  <dd className="font-mono text-[#1F2937]">{REQUIRED_COLUMNS.join(', ')}</dd>
                </div>
                <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                  <dt className="font-medium text-[#7F1D1D]">Wykryto w pliku:</dt>
                  <dd className="font-mono text-[#1F2937]">
                    {error.detectedColumns && error.detectedColumns.length > 0
                      ? error.detectedColumns.join(', ')
                      : '(brak rozpoznanych nagłówków)'}
                  </dd>
                </div>
              </dl>
            )}

            {error.warnings && error.warnings.length > 0 && (
              <ul className="mt-4 space-y-1 border-t border-[#FECACA] pt-3.5 text-xs text-[#7F1D1D]">
                {error.warnings.slice(0, 6).map((warning, idx) => (
                  <li key={`${warning.rowNumber}-${idx}`} className="tabular-nums">
                    <span className="font-mono font-medium">Wiersz {warning.rowNumber}:</span>{' '}
                    {warning.message}
                  </li>
                ))}
                {error.warnings.length > 6 && (
                  <li className="text-[#991B1B]">
                    …oraz jeszcze {error.warnings.length - 6} podobnych problemów.
                  </li>
                )}
              </ul>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onSelectAnotherFile}
                className="inline-flex min-h-[40px] items-center rounded-md border border-[#FCA5A5] bg-white px-4 py-2 text-xs font-medium text-[#991B1B] transition-colors hover:bg-[#FEF2F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] whitespace-nowrap shrink-0"
              >
                Wybierz inny plik
              </button>
            </div>
          </div>
        </div>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Zamknij komunikat o błędzie"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[#991B1B] transition-colors hover:bg-[#FEE2E2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
