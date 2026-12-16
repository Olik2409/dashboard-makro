import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import { ArrowLeft, RefreshCw, Upload } from 'lucide-react';
import { fetchEurostatDashboardData } from './api/eurostat';
import { filterRecordsByYearRange, getFullYearRange } from './charts/chartData';
import { formatEurostatUpdated, pluralizePolish } from './charts/formatters';
import { IndicatorChartsSection } from './charts/IndicatorChartsSection';
import { YearRangeFilter } from './charts/YearRangeFilter';
import { ApiErrorBanner } from './components/ApiErrorBanner';
import { DashboardSkeleton } from './components/DashboardSkeleton';
import { DataPreviewTable } from './components/DataPreviewTable';
import { ErrorBanner } from './components/ErrorBanner';
import { EurostatDashboardView } from './components/EurostatDashboardView';
import { FileDropzone } from './components/FileDropzone';
import { WarningsDisclosure } from './components/WarningsDisclosure';
import {
  ACCEPTED_FILE_TYPES,
  importCsvString,
  importSpreadsheetFile,
} from './importer/fileImporter';
import type { SampleFileDefinition } from './samples/sampleCsv';
import type {
  ApiErrorInfo,
  EurostatSourceInfo,
  ImportedDataset,
  ImportError,
  YearRange,
} from './types/data';

type AppMode = 'eurostat' | 'custom';
type ActiveTab = 'charts' | 'table';

const DASHBOARD_TITLE =
  'Czy krzywa Phillipsa działa w Polsce? Inflacja i bezrobocie 2004-2026 na tle strefy euro';

function formatDelimiterLabel(delimiter: ',' | ';'): string {
  return delimiter === ';' ? 'separator: średnik (;)' : 'separator: przecinek (,)';
}

function formatGranularityLabel(granularity: ImportedDataset['granularity']): string {
  if (granularity === 'year') {
    return 'daty roczne';
  }
  if (granularity === 'month') {
    return 'daty miesięczne';
  }
  return 'daty roczne i miesięczne';
}

/**
 * Pierwszy rok dostepny w filtrze. Dane z API zaczynaja sie w 2004 r. (wejscie Polski do UE),
 * wiec wybor lat 2000-2003 daje pusty zakres i osobny komunikat zamiast pustych wykresow.
 */
const FILTER_FIRST_YEAR = 2000;

function buildFilterYears(dataYears: number[]): number[] {
  if (dataYears.length === 0) return dataYears;
  const earlier: number[] = [];
  for (let year = FILTER_FIRST_YEAR; year < dataYears[0]; year += 1) earlier.push(year);
  return [...earlier, ...dataYears];
}

export function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const [mode, setMode] = useState<AppMode>('eurostat');
  const [activeTab, setActiveTab] = useState<ActiveTab>('charts');
  const [isPageDragging, setIsPageDragging] = useState(false);

  // Eurostat live API state
  const [eurostatDataset, setEurostatDataset] = useState<ImportedDataset | null>(null);
  const [eurostatMeta, setEurostatMeta] = useState<EurostatSourceInfo | null>(null);
  const [eurostatYearRange, setEurostatYearRange] = useState<YearRange>({
    fromYear: 2004,
    toYear: 2026,
  });
  const [isApiLoading, setIsApiLoading] = useState(true);
  const [apiError, setApiError] = useState<ApiErrorInfo | null>(null);

  // Fallback local file import state
  const [customDataset, setCustomDataset] = useState<ImportedDataset | null>(null);
  const [customYearRange, setCustomYearRange] = useState<YearRange>({
    fromYear: 0,
    toYear: 0,
  });
  const [customIndicators, setCustomIndicators] = useState<string[]>([]);
  const [isFileLoading, setIsFileLoading] = useState(false);
  const [fileError, setFileError] = useState<ImportError | null>(null);

  const loadFromEurostat = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    // Kazde pobranie zaczyna od czystego stanu: widac szkielet ladowania, a przy bledzie
    // sam komunikat z przyciskiem ponowienia (bez nieaktualnych wykresow pod spodem).
    setEurostatDataset(null);
    setEurostatMeta(null);
    setIsApiLoading(true);
    setApiError(null);

    try {
      const result = await fetchEurostatDashboardData(controller.signal);
      if (controller.signal.aborted) {
        return;
      }

      if (result.ok) {
        setEurostatDataset(result.dataset);
        setEurostatMeta(result.meta);
        setEurostatYearRange(getFullYearRange(result.dataset.years));
        setApiError(null);
      } else {
        setApiError(result.error);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setApiError({
        title: 'Błąd połączenia z API Eurostat',
        message: 'Nie udało się pobrać danych z Eurostat Statistics API.',
      });
    } finally {
      if (!controller.signal.aborted) {
        setIsApiLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadFromEurostat();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadFromEurostat]);

  const applyCustomDataset = (next: ImportedDataset) => {
    setCustomDataset(next);
    setFileError(null);
    setCustomYearRange(getFullYearRange(next.years));
    setCustomIndicators(next.indicators.slice(0, 2));
    setMode('custom');
    setActiveTab('charts');
  };

  const handleOpenFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleEnterCustomMode = () => {
    setMode('custom');
    setActiveTab('charts');
    setFileError(null);
  };

  const handleReturnToEurostat = () => {
    setMode('eurostat');
    setActiveTab('charts');
    if (!eurostatDataset && !isApiLoading) {
      void loadFromEurostat();
    }
  };

  const handleProcessFile = async (file: File) => {
    setMode('custom');
    setIsFileLoading(true);
    const result = await importSpreadsheetFile(file);
    setIsFileLoading(false);

    if (result.ok) {
      applyCustomDataset(result.dataset);
    } else {
      setFileError(result.error);
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) {
      void handleProcessFile(file);
    }
  };

  const handleLoadSample = (sample: SampleFileDefinition) => {
    const result = importCsvString(sample.csvContent, sample.fileName, true);
    if (result.ok) {
      applyCustomDataset(result.dataset);
    } else {
      setFileError(result.error);
    }
  };

  const handleCustomIndicatorChange = (slotIndex: number, indicator: string) => {
    setCustomIndicators((prev) => {
      const next = [...prev];
      next[slotIndex] = indicator;
      return next;
    });
  };

  const handleWorkspaceDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsPageDragging(true);
  };

  const handleWorkspaceDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const handleWorkspaceDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsPageDragging(false);
    }
  };

  const handleWorkspaceDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsPageDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleProcessFile(file);
    }
  };

  const activeDataset = mode === 'eurostat' ? eurostatDataset : customDataset;
  const activeYearRange = mode === 'eurostat' ? eurostatYearRange : customYearRange;

  const filteredTableRecords = useMemo(() => {
    if (!activeDataset) {
      return [];
    }
    return filterRecordsByYearRange(activeDataset.records, activeYearRange);
  }, [activeDataset, activeYearRange]);

  const showNavTabs =
    (mode === 'eurostat' && eurostatDataset !== null) ||
    (mode === 'custom' && customDataset !== null);

  return (
    <div
      onDragEnter={handleWorkspaceDragEnter}
      onDragOver={handleWorkspaceDragOver}
      onDragLeave={handleWorkspaceDragLeave}
      onDrop={handleWorkspaceDrop}
      className="relative flex min-h-screen flex-col bg-[#F7F8FA] text-[#111827]"
    >
      <input
        ref={fileInputRef}
        id="local-file-input"
        type="file"
        accept={ACCEPTED_FILE_TYPES}
        onChange={handleFileInputChange}
        className="sr-only"
      />

      {/* Strict 3-zone Top Bar Contract */}
      <header className="border-b border-[#E2E6EC] bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={handleReturnToEurostat}
            className="font-display text-lg font-bold tracking-tight text-[#111827] transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E40AF] whitespace-nowrap shrink-0"
          >
            Krzywa Phillipsa · PL
          </button>

          {showNavTabs ? (
            <nav aria-label="Widok danych" className="flex items-center gap-6 text-sm font-medium">
              <button
                type="button"
                onClick={() => setActiveTab('charts')}
                aria-current={activeTab === 'charts' ? 'page' : undefined}
                className={`min-h-[40px] border-b-2 px-0.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] ${
                  activeTab === 'charts'
                    ? 'border-[#1E40AF] text-[#111827]'
                    : 'border-transparent text-[#64748B] hover:text-[#111827]'
                }`}
              >
                {mode === 'eurostat' ? 'Dashboard' : 'Wykresy'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('table')}
                aria-current={activeTab === 'table' ? 'page' : undefined}
                className={`min-h-[40px] border-b-2 px-0.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] ${
                  activeTab === 'table'
                    ? 'border-[#1E40AF] text-[#111827]'
                    : 'border-transparent text-[#64748B] hover:text-[#111827]'
                }`}
              >
                Tabela danych
              </button>
            </nav>
          ) : (
            <div aria-hidden="true" />
          )}

          <div className="shrink-0">
            <button
              type="button"
              onClick={mode === 'custom' ? handleOpenFilePicker : handleEnterCustomMode}
              disabled={isFileLoading}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#111827] transition-colors duration-150 hover:bg-[#F7F8FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] disabled:cursor-wait disabled:opacity-65 whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Wczytaj własny plik
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {mode === 'eurostat' ? (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0 max-w-4xl">
                <h1 className="text-[clamp(1.55rem,2.6vw,2.15rem)] font-bold leading-[1.2] tracking-tight text-[#111827]">
                  {DASHBOARD_TITLE}
                </h1>

                {eurostatMeta && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] tabular-nums text-[#64748B]">
                    <span>Źródło: Eurostat</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-xs text-[#374151]">
                      {eurostatMeta.inflationDatasetCode}
                    </span>
                    <span>({formatEurostatUpdated(eurostatMeta.inflationUpdated)})</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-xs text-[#374151]">
                      {eurostatMeta.unemploymentDatasetCode}
                    </span>
                    <span>({formatEurostatUpdated(eurostatMeta.unemploymentUpdated)})</span>
                  </div>
                )}
              </div>

              {eurostatDataset && (
                <button
                  type="button"
                  onClick={() => void loadFromEurostat()}
                  disabled={isApiLoading}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-medium text-[#1F2937] transition-colors hover:bg-[#F7F8FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] disabled:cursor-wait disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isApiLoading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  Odśwież API
                </button>
              )}
            </div>

            {isApiLoading && !eurostatDataset && <DashboardSkeleton />}

            {apiError && (
              <ApiErrorBanner
                error={apiError}
                onRetry={() => void loadFromEurostat()}
                onUploadOwnFile={handleEnterCustomMode}
                isRetrying={isApiLoading}
              />
            )}

            {eurostatDataset && eurostatMeta && (
              <>
                <YearRangeFilter
                  years={buildFilterYears(eurostatDataset.years)}
                  range={eurostatYearRange}
                  onChange={setEurostatYearRange}
                  defaultRange={getFullYearRange(eurostatDataset.years)}
                  allIndicators={[]}
                  selectedIndicators={[]}
                  onIndicatorChange={() => {}}
                />

                {activeTab === 'charts' ? (
                  <EurostatDashboardView
                    dataset={eurostatDataset}
                    meta={eurostatMeta}
                    yearRange={eurostatYearRange}
                    onResetYearRange={() =>
                      setEurostatYearRange(getFullYearRange(eurostatDataset.years))
                    }
                  />
                ) : (
                  <DataPreviewTable
                    records={filteredTableRecords}
                    indicators={eurostatDataset.indicators}
                    areas={eurostatDataset.areas}
                    yearRange={eurostatYearRange}
                  />
                )}
              </>
            )}
          </div>
        ) : (
          /* Fallback local file import mode */
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8ECF1] pb-4">
              <button
                type="button"
                onClick={handleReturnToEurostat}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-[#1E40AF] transition-colors hover:text-[#1E3A8A] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Wróć do dashboardu Eurostat
              </button>

              <span className="text-xs text-[#64748B]">
                Tryb zapasowy · odczyt lokalnego pliku CSV, XLS lub XLSX
              </span>
            </div>

            {fileError && (
              <ErrorBanner
                error={fileError}
                onSelectAnotherFile={handleOpenFilePicker}
                onDismiss={customDataset ? () => setFileError(null) : undefined}
              />
            )}

            {isFileLoading && (
              <div aria-busy="true" aria-live="polite" className="space-y-6">
                <div className="h-[74px] animate-pulse rounded-lg border border-[#E2E6EC] bg-white" />
                <div className="h-[380px] animate-pulse rounded-lg border border-[#E2E6EC] bg-white" />
              </div>
            )}

            {!isFileLoading && !customDataset && (
              <FileDropzone
                onPickFileClick={handleOpenFilePicker}
                onFileDrop={(file) => void handleProcessFile(file)}
                onLoadSample={handleLoadSample}
                isLoading={isFileLoading}
              />
            )}

            {!isFileLoading && customDataset && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                  <div className="min-w-0">
                    <h1 className="truncate text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">
                      {customDataset.source.fileName}
                    </h1>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] tabular-nums text-[#64748B]">
                      {customDataset.source.isSample && (
                        <>
                          <span>Dane przykładowe</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{customDataset.source.format.toUpperCase()}</span>
                      {customDataset.source.sheetName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>arkusz: {customDataset.source.sheetName}</span>
                        </>
                      )}
                      {customDataset.source.delimiter && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatDelimiterLabel(customDataset.source.delimiter)}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>
                        {pluralizePolish(
                          customDataset.records.length,
                          'rekord',
                          'rekordy',
                          'rekordów',
                        )}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {pluralizePolish(
                          customDataset.indicators.length,
                          'wskaźnik',
                          'wskaźniki',
                          'wskaźników',
                        )}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatGranularityLabel(customDataset.granularity)}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCustomDataset(null);
                      setFileError(null);
                    }}
                    className="min-h-[36px] text-xs font-medium text-[#4B5563] transition-colors hover:text-[#111827] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] whitespace-nowrap shrink-0"
                  >
                    Zamknij plik
                  </button>
                </div>

                <WarningsDisclosure warnings={customDataset.warnings} />

                <YearRangeFilter
                  years={customDataset.years}
                  range={customYearRange}
                  onChange={setCustomYearRange}
                  allIndicators={customDataset.indicators}
                  selectedIndicators={customIndicators}
                  onIndicatorChange={handleCustomIndicatorChange}
                />

                {activeTab === 'charts' ? (
                  <IndicatorChartsSection
                    dataset={customDataset}
                    selectedIndicators={customIndicators}
                    yearRange={customYearRange}
                  />
                ) : (
                  <DataPreviewTable
                    records={filteredTableRecords}
                    indicators={customDataset.indicators}
                    areas={customDataset.areas}
                    yearRange={customYearRange}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="mt-auto border-t border-[#E8ECF1] bg-white/70">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-4 text-xs text-[#64748B] sm:px-6 lg:px-8">
          <span>
            Dane makroekonomiczne pobierane bezpośrednio z publicznego API Eurostat (prc_hicp_minr,
            une_rt_m) bez klucza API.
          </span>
          <span>Pliki lokalne odczytywane są wyłącznie w przeglądarce.</span>
          <span className="basis-full">
            Projekt zaliczeniowy z Computer Science, Akademia Leona Koźmińskiego. Autorzy: Oliwier
            Kochanowicz, Emilia Skowrońska, Roksana Skowrońska.
          </span>
        </div>
      </footer>

      {isPageDragging && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#F7F8FA]/85 p-6 backdrop-blur-[2px]"
        >
          <div className="rounded-lg border-2 border-dashed border-[#1E40AF] bg-white px-10 py-8 text-center">
            <p className="font-display text-base font-semibold text-[#111827]">
              Upuść plik CSV, XLS lub XLSX
            </p>
            <p className="mt-1 text-xs text-[#4B5563]">
              Otworzy dane lokalne w trybie zapasowym
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
