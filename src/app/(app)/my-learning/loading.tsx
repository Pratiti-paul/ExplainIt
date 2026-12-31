export default function MyLearningLoading() {
  return (
    <div aria-busy="true" aria-label="Loading enrolled courses" className="flex flex-col gap-7">
      <div className="border-b border-border-subtle pb-6">
        <div className="h-3 w-28 animate-pulse rounded-pill bg-blush/60" />
        <div className="mt-3 h-9 w-56 animate-pulse rounded-md bg-blush/45" />
        <div className="mt-2 h-4 w-80 max-w-full animate-pulse rounded-md bg-surface-subtle" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-card border border-border bg-surface-elevated"
          >
            <div className="aspect-[16/9] animate-pulse bg-blush/35" />
            <div className="flex flex-col gap-2.5 p-5">
              <div className="h-4 w-24 animate-pulse rounded-pill bg-blush/45" />
              <div className="h-5 w-3/4 animate-pulse rounded-sm bg-surface-subtle" />
              <div className="h-2 w-full animate-pulse rounded-pill bg-surface-subtle" />
              <div className="mt-2 h-9 w-full animate-pulse rounded-sm bg-surface-subtle" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
