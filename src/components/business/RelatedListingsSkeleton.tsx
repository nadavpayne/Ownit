/** Placeholder for RelatedListings while it streams in; same layout, gray blocks. */
export function RelatedListingsSkeleton() {
  return (
    <div aria-hidden="true" className="mt-12 animate-pulse border-t border-slate-200 pt-8">
      <div className="mb-4 h-7 w-64 rounded bg-slate-200" />
      <div className="-mx-4 flex gap-4 overflow-hidden px-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:px-0">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="w-[80%] shrink-0 overflow-hidden rounded-2xl border border-slate-200 sm:w-[45%] lg:w-auto">
            <div className="aspect-[4/3] bg-slate-100" />
            <div className="space-y-2 p-4">
              <div className="h-4 w-3/4 rounded bg-slate-200" />
              <div className="h-4 w-1/2 rounded bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
