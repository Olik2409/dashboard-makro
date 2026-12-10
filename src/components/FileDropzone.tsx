import { useState, type DragEvent } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { SAMPLE_FILES, triggerCsvDownload, type SampleFileDefinition } from '../samples/sampleCsv';

interface FileDropzoneProps {
  onPickFileClick: () => void;
  onFileDrop: (file: File) => void;
  onLoadSample: (sample: SampleFileDefinition) => void;
  isLoading: boolean;
}

const FORMAT_EXAMPLE_ROWS = [
  { data: '2004-01', wskaznik: 'Inflacja CPI', wartosc: '1,6', jednostka: '%' },
  { data: '2004-02', wskaznik: 'Inflacja CPI', wartosc: '', jednostka: '%' },
  { data: '2004-01', wskaznik: 'Bezrobocie', wartosc: '20,6', jednostka: '%' },
  { data: '2023', wskaznik: 'PKB (r/r)', wartosc: '0.2', jednostka: '%' },
] as const;

export function FileDropzone({
  onPickFileClick,
  onFileDrop,
  onLoadSample,
  isLoading,
}: FileDropzoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragActive) {
      setIsDragActive(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragActive(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragActive(false);

    const droppedFile = event.dataTransfer.files?.[0];
    if (droppedFile) {
      onFileDrop(droppedFile);
    }
  };

  return (
    <section
      aria-label="Wczytywanie pliku z danymi"
      className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10"
    >
      <div className="lg:col-span-7">
        <h1 className="max-w-xl text-[clamp(1.85rem,3vw,2.5rem)] font-bold leading-[1.15] tracking-tight text-[#111827]">
          Wykresy liniowe z lokalnych plików danych
        </h1>
        <p className="mt-3 max-w-[58ch] text-[15px] leading-relaxed text-[#4B5563]">
          Wczytaj plik CSV, XLS lub XLSX bezpośrednio w przeglądarce. Wiersze zostaną uporządkowane
          według daty, dla każdego z dwóch wskaźników powstanie osobny wykres liniowy ze wspólnym
          filtrem lat, a puste wartości pozostaną przerwami.
        </p>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`mt-7 flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-14 text-center transition-colors duration-150 sm:px-10 sm:py-16 ${
            isDragActive
              ? 'border-[#1E40AF] bg-[#EFF6FF]/70'
              : 'border-[#CBD5E1] bg-white hover:border-[#94A3B8]'
          }`}
        >
          <FileSpreadsheet
            className={`h-9 w-9 transition-colors duration-150 ${
              isDragActive ? 'text-[#1E40AF]' : 'text-[#64748B]'
            }`}
            strokeWidth={1.6}
            aria-hidden="true"
          />

          <p className="mt-4 text-sm font-medium text-[#111827]">
            {isDragActive ? 'Upuść plik, aby wczytać dane' : 'Otwórz arkusz z dysku'}
          </p>

          <button
            type="button"
            onClick={onPickFileClick}
            disabled={isLoading}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#1E40AF] px-7 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] disabled:cursor-wait disabled:opacity-65 whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            {isLoading ? 'Wczytywanie…' : 'Wybierz plik'}
          </button>

          <p className="mt-3 text-xs text-[#64748B]">lub przeciągnij i upuść plik w to pole</p>

          <p className="mt-6 text-xs text-[#64748B]">
            <span>CSV (przecinek lub średnik)</span>
            <span aria-hidden="true" className="mx-2">
              ·
            </span>
            <span>XLS i XLSX (pierwszy arkusz)</span>
          </p>
        </div>
      </div>

      <aside
        aria-label="Wymagany format pliku"
        className="rounded-lg border border-[#E2E6EC] bg-white p-6 lg:col-span-5 lg:mt-2"
      >
        <h2 className="text-sm font-semibold text-[#111827]">Wymagane nagłówki kolumn</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#4B5563]">
          Pierwszy wiersz pliku powinien zawierać cztery kolumny. Pole{' '}
          <span className="font-mono text-xs text-[#111827]">data</span> obsługuje rok (
          <span className="font-mono text-xs tabular-nums text-[#111827]">2023</span>) albo rok i
          miesiąc (<span className="font-mono text-xs tabular-nums text-[#111827]">2004-01</span>).
          Pusta komórka w kolumnie{' '}
          <span className="font-mono text-xs text-[#111827]">wartosc</span> nie jest zamieniana na
          zero.
        </p>

        <div className="mt-4 overflow-x-auto border-y border-[#E2E6EC]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E6EC] text-[#111827]">
                <th scope="col" className="py-2 pr-3 font-mono font-medium">
                  data
                </th>
                <th scope="col" className="py-2 pr-3 font-mono font-medium">
                  wskaznik
                </th>
                <th scope="col" className="py-2 pr-3 text-right font-mono font-medium">
                  wartosc
                </th>
                <th scope="col" className="py-2 text-right font-mono font-medium">
                  jednostka
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F5] text-[#374151]">
              {FORMAT_EXAMPLE_ROWS.map((row, index) => (
                <tr key={index}>
                  <td className="py-2 pr-3 font-mono tabular-nums whitespace-nowrap">{row.data}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{row.wskaznik}</td>
                  <td className="py-2 pr-3 text-right font-mono tabular-nums whitespace-nowrap">
                    {row.wartosc === '' ? (
                      <span className="font-sans italic text-[#94A3B8]">puste</span>
                    ) : (
                      row.wartosc
                    )}
                  </td>
                  <td className="py-2 text-right font-mono whitespace-nowrap">{row.jednostka}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5">
          <h3 className="text-xs font-semibold text-[#374151]">Pliki przykładowe</h3>
          <ul className="mt-2.5 divide-y divide-[#EEF1F5]">
            {SAMPLE_FILES.map((sample) => (
              <li
                key={sample.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
              >
                <span className="text-[13px] text-[#374151]">{sample.label}</span>
                <div className="flex items-center gap-4 shrink-0">
                  <button
                    type="button"
                    onClick={() => onLoadSample(sample)}
                    className="min-h-[36px] text-xs font-medium text-[#1E40AF] transition-colors hover:text-[#1E3A8A] hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] whitespace-nowrap shrink-0"
                  >
                    Otwórz przykład
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerCsvDownload(sample.fileName, sample.csvContent)}
                    className="inline-flex min-h-[36px] items-center gap-1 text-xs text-[#4B5563] transition-colors hover:text-[#111827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E40AF] whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    CSV
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </section>
  );
}
