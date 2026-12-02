export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10" aria-busy="true" aria-label="Loading product">
      <div className="skeleton mb-5 h-4 w-56" />
      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        <div className="space-y-3"><div className="skeleton aspect-square rounded-2xl" /><div className="flex gap-2.5">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-16 w-16 rounded-xl sm:h-20 sm:w-20" />)}</div></div>
        <div className="space-y-5"><div className="skeleton h-3 w-24" /><div className="skeleton h-8 w-4/5" /><div className="skeleton h-4 w-40" /><div className="skeleton h-9 w-48" /><div className="skeleton h-12 w-full" /><div className="skeleton h-24 w-full rounded-2xl" /></div>
      </div>
    </div>
  );
}
