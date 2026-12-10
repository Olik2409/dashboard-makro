import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Upload } from 'lucide-react';
import { filterRecordsByYearRange, getFullYearRange } from './charts/chartData';
import { pluralizePolish } from './charts/formatters';
import { IndicatorChartsSection } from './charts/IndicatorChartsSection';
import { YearRangeFilter } from './charts/YearRangeFilter';
import { DataPreviewTable } from './components/DataPreviewTable';
import { ErrorBanner } from './components/ErrorBanner';
import { FileDropzone } from './components/FileDropzone';
import { WarningsDisclosure } from './components/WarningsDisclosure';
import {
  ACCEPTED_FILE_TYPES,
  importCsvString,
  importSpreadsheetFile,
} from './importer/fileImporter';
import type { SampleFileDefinition } from './samples/sampleCsv';
import type { ImportedDataset, ImportError, YearRange } from './types/data';

type ActiveTab = 'charts' | 'table';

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

export function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);

  const [dataset, setDataset] = useState<ImportedDataset | null>(null);
  const [error, setError] = useState<ImportError | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPageDragging, setIsPageDragging] = useState(false);
  const [yearRange, setYearRange] = useState<YearRange>({ fromYear: 0, toYear: 0 });
  const [selectedIndicators, setSelectedIndicators] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('charts');

  const applyLoadedDataset = (next: ImportedDataset) => {
    setDataset(next);
    setError(null);
    setYearRange(getFullYearRange(next.years));
    setSelectedIndicators(next.indicators.slice(0, 2));
    setActiveTab('charts');
  };

  const handleOpenFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleProcessFile = async (file: File) => {
    setIsLoading(true);
    const result = await importSpreadsheetFile(file);
    setIsLoading(false);

    if (result.ok) {
      applyLoadedDataset(result.dataset);
    } else {
      setError(result.error);
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset input value so re-uploading the same edited file always triggers onChange
    event.target.value = '';
    if (file) {
      void handleProcessFile(file);
    }
  };

  const handleLoadSample = (sample: SampleFileDefinition) => {
    const result = importCsvString(sample.csvContent, sample.fileName, true);
    if (result.ok) {
      applyLoadedDataset(result.dataset);
    } else {
      setError(result.error);
    }
  };

  const handleIndicatorChange = (slotIndex: number, indicator: string) => {
    setSelectedIndicators((prev) => {
      const next = [...prev];
      next[slotIndex] = indicator;
      return next;
    });
  };

  const handleReturnHome = () => {
    setDataset(null);
    setError(null);
    setActiveTab('charts');
  };

  const handleWorkspaceDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!dataset) {
      return;
    }
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsPageDragging(true);
  };

  const handleWorkspaceDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!dataset) {
      return;
    }
    event.preventDefault();
  };

  const handleWorkspaceDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!dataset) {
      return;
    }
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsPageDragging(false);
    }
  };

  const handleWorkspaceDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!dataset) {
      return;
    }
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsPageDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleProcessFile(file);
    }
  };

  const filteredTableRecords = useMemo(() => {
    if (!dataset) {
      return [];
    }
    return filterRecordsByYearRange(dataset.records, yearRange);
  }, [dataset, yearRange]);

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

      <header className="border-b border-[#E2E6EC] bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={handleReturnHome}
            className="font-display text-lg font-bold tracking-tight text-[#111827] transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E40AF] whitespace-nowrap shrink-0"
          >
            Szeregi
          </button>

          {dataset ? (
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
                Wykresy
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
              onClick={handleOpenFilePicker}
              disabled={isLoading}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] disabled:cursor-wait disabled:opacity-65 whitespace-nowrap shrink-0 ${
                dataset
                  ? 'bg-[#1E40AF] text-white hover:bg-[#1E3A8A]'
                  : 'border border-[#CBD5E1] bg-white text-[#111827] hover:bg-[#F7F8FA]'
              }`}
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Wybierz plik
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {error && (
          <div className="mb-6">
            <ErrorBanner
              error={error}
              onSelectAnotherFile={handleOpenFilePicker}
              onDismiss={dataset ? () => setError(null) : undefined}
            />
          </div>
        )}

        {isLoading && (
          <div aria-busy="true" aria-live="polite" className="space-y-6">
            <div className="h-[74px] animate-pulse rounded-lg border border-[#E2E6EC] bg-white" />
            <div className="h-[420px] animate-pulse rounded-lg border border-[#E2E6EC] bg-white" />
            <div className="h-[420px] animate-pulse rounded-lg border border-[#E2E6EC] bg-white" />
          </div>
        )}

        {!isLoading && !dataset && (
          <FileDropzone
            onPickFileClick={handleOpenFilePicker}
            onFileDrop={(file) => void handleProcessFile(file)}
            onLoadSample={handleLoadSample}
            isLoading={isLoading}
          />
        )}

        {!isLoading && dataset && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold tracking-tight text-[#111827] sm:text-2xl">
                  {dataset.source.fileName}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] tabular-nums text-[#64748B]">
                  {dataset.source.isSample && (
                    <>
                      <span>Dane przykładowe</span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span>{dataset.source.format.toUpperCase()}</span>
                  {dataset.source.sheetName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>arkusz: {dataset.source.sheetName}</span>
                    </>
                  )}
                  {dataset.source.delimiter && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{formatDelimiterLabel(dataset.source.delimiter)}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>
                    {pluralizePolish(dataset.records.length, 'rekord', 'rekordy', 'rekordów')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {pluralizePolish(
                      dataset.indicators.length,
                      'wskaźnik',
                      'wskaźniki',
                      'wskaźników',
                    )}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatGranularityLabel(dataset.granularity)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleReturnHome}
                className="min-h-[36px] text-xs font-medium text-[#4B5563] transition-colors hover:text-[#111827] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] whitespace-nowrap shrink-0"
              >
                Zamknij plik
              </button>
            </div>

            <WarningsDisclosure warnings={dataset.warnings} />

            <YearRangeFilter
              years={dataset.years}
              range={yearRange}
              onChange={setYearRange}
              allIndicators={dataset.indicators}
              selectedIndicators={selectedIndicators}
              onIndicatorChange={handleIndicatorChange}
            />

            {activeTab === 'charts' ? (
              <IndicatorChartsSection
                dataset={dataset}
                selectedIndicators={selectedIndicators}
                yearRange={yearRange}
              />
            ) : (
              <DataPreviewTable
                records={filteredTableRecords}
                indicators={dataset.indicators}
                yearRange={yearRange}
              />
            )}
          </div>
        )}
      </main>

      <footer className="mt-auto border-t border-[#E8ECF1] bg-white/70">
        <div className="mx-auto max-w-[1200px] px-4 py-4 text-xs text-[#64748B] sm:px-6 lg:px-8">
          Pliki są odczytywane wyłącznie lokalnie w przeglądarce i nie są przesyłane na żaden
          serwer.
        </div>
      </footer>

      {isPageDragging && dataset && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#F7F8FA]/85 p-6 backdrop-blur-[2px]"
        >
          <div className="rounded-lg border-2 border-dashed border-[#1E40AF] bg-white px-10 py-8 text-center">
            <p className="font-display text-base font-semibold text-[#111827]">
              Upuść plik CSV, XLS lub XLSX
            </p>
            <p className="mt-1 text-xs text-[#4B5563]">Zastąpi aktualnie wyświetlany zestaw danych</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
