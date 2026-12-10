import { AlertCircle, RefreshCw, Upload } from 'lucide-react';
import type { ApiErrorInfo } from '../types/data';

interface ApiErrorBannerProps {
  error: ApiErrorInfo;
  onRetry: () => void;
  onUploadOwnFile: () => void;
  isRetrying: boolean;
}

export function ApiErrorBanner({
  error,
  onRetry,
  onUploadOwnFile,
  isRetrying,
}: ApiErrorBannerProps) {
  return (
    <section
      role="alert"
      className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-6 text-[#7F1D1D] sm:p-7"
    >
      <div className="flex items-start gap-3.5">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-[#991B1B]">{error.title}</h2>
          <p className="mt-1.5 max-w-[68ch] text-sm leading-relaxed text-[#7F1D1D]">
            {error.message}
          </p>

          {error.details && (
            <p className="mt-2.5 border-t border-[#FECACA] pt-2.5 font-mono text-xs text-[#991B1B]">
              Szczegóły: {error.details}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              disabled={isRetrying}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[#B91C1C] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#991B1B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] disabled:cursor-wait disabled:opacity-65 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRetrying ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Spróbuj ponownie
            </button>

            <button
              type="button"
              onClick={onUploadOwnFile}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[#FCA5A5] bg-white px-4 py-2 text-sm font-medium text-[#991B1B] transition-colors hover:bg-[#FEF2F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B91C1C] whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Wczytaj własny plik
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
