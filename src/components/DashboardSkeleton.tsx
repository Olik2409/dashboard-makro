export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-6">
      <div className="rounded-lg border border-[#E2E6EC] bg-white px-5 py-4 text-sm text-[#4B5563]">
        Pobieranie danych z Eurostat Statistics API (zbiory{' '}
        <span className="font-mono text-xs text-[#111827]">prc_hicp_minr</span> oraz{' '}
        <span className="font-mono text-xs text-[#111827]">une_rt_m</span>)…
      </div>

      <div className="h-[74px] animate-pulse rounded-lg border border-[#E2E6EC] bg-white" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((slot) => (
          <div
            key={slot}
            className="h-[156px] animate-pulse rounded-lg border border-[#E2E6EC] bg-white p-5"
          >
            <div className="h-3.5 w-2/3 rounded bg-[#EEF1F5]" />
            <div className="mt-5 h-8 w-1/2 rounded bg-[#E2E6EC]" />
            <div className="mt-4 h-3 w-3/4 rounded bg-[#EEF1F5]" />
          </div>
        ))}
      </div>

      <div className="h-[400px] animate-pulse rounded-lg border border-[#E2E6EC] bg-white" />
      <div className="h-[400px] animate-pulse rounded-lg border border-[#E2E6EC] bg-white" />
    </div>
  );
}
