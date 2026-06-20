import { Skeleton } from "@/components/Skeleton";

function OverviewCardSkeleton() {
  return (
    <div className="surface overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-11 w-11 rounded-2xl" />
        <Skeleton className="h-6 w-14 rounded-full" />
      </div>
      <Skeleton className="mt-5 h-3 w-16" />
      <Skeleton className="mt-3 h-8 w-28" />
      <Skeleton className="mt-2 h-3 w-24" />
    </div>
  );
}

function ChartCardSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <div className="surface p-5 md:p-6">
      <div className="mb-6 flex items-start gap-3">
        <Skeleton className="h-10 w-10 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-48" />
        </div>
      </div>
      <div className="space-y-3">
        {tall && (
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
          </div>
        )}
        <Skeleton className={`w-full rounded-2xl ${tall ? "h-72" : "h-72"}`} />
      </div>
    </div>
  );
}

export function InsightsSkeleton() {
  return (
    <div className="mt-6 space-y-6" aria-label="Loading AI insights" aria-busy="true">
      <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-4 dark:border-slate-700 dark:bg-slate-900/60">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="mt-2 h-3 w-[92%]" />
        <Skeleton className="mt-2 h-3 w-[78%]" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="surface space-y-3 p-4">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-[88%] rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

type DashboardSkeletonProps = {
  showInsights?: boolean;
};

export function DashboardSkeleton({ showInsights = true }: DashboardSkeletonProps) {
  return (
    <div
      className="mx-auto max-w-6xl space-y-6 px-4 py-6 md:space-y-8 md:px-6 md:py-8"
      aria-label="Loading dashboard"
      aria-busy="true"
    >
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-10 w-64 max-w-full" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex flex-wrap gap-3">
          <Skeleton className="h-10 w-36 rounded-xl" />
          <Skeleton className="h-10 w-32 rounded-xl" />
          <Skeleton className="h-10 w-24 rounded-xl" />
        </div>
      </header>

      <section className="surface-gradient overflow-hidden p-6 md:p-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-14 w-48 max-w-full md:h-16" />
            <Skeleton className="h-8 w-36 rounded-full" />
          </div>
          <div className="grid w-full grid-cols-2 gap-3 sm:max-w-md">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-16 rounded-2xl" />
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <OverviewCardSkeleton key={item} />
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ChartCardSkeleton tall />
        </div>
        <div className="lg:col-span-2">
          <ChartCardSkeleton />
        </div>
      </section>

      <ChartCardSkeleton />

      {showInsights && (
        <section className="surface-gradient overflow-hidden p-6 md:p-8">
          <div className="flex items-start gap-4">
            <Skeleton className="h-11 w-11 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-4 w-56" />
            </div>
          </div>
          <InsightsSkeleton />
        </section>
      )}
    </div>
  );
}
