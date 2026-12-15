export function SkeletonCard({ className = "" }) {
  return (
    <div
      className={`bg-surface-1 rounded-card border border-edge overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <div className="animate-pulse p-4 space-y-3">
        <div className="h-4 bg-surface-2 rounded-lg w-1/3" />
        <div className="h-3 bg-surface-2 rounded-lg w-2/3" />
        <div className="h-3 bg-surface-2 rounded-lg w-1/2" />
      </div>
    </div>
  );
}

export function SkeletonRow({ className = "" }) {
  return (
    <div
      className={`flex items-center gap-3 p-3 animate-pulse ${className}`}
      aria-hidden="true"
    >
      <div className="w-12 h-12 rounded-input bg-surface-2 shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-surface-2 rounded-lg w-3/4" />
        <div className="h-2.5 bg-surface-2 rounded-lg w-1/2" />
      </div>
    </div>
  );
}

export function SkeletonGrid({ count = 3 }) {
  return (
    <div className="grid grid-cols-3 gap-3" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse bg-surface-1 rounded-card p-3.5 border border-edge"
        >
          <div className="h-3 bg-surface-2 rounded w-1/2 mb-2.5" />
          <div className="h-6 bg-surface-2 rounded-lg w-2/3 mb-1.5" />
          <div className="h-2.5 bg-surface-2 rounded w-3/4" />
        </div>
      ))}
    </div>
  );
}

export default function LoadingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading view"
      className="min-h-[60dvh] w-full max-w-4xl mx-auto px-4 py-6 space-y-4 animate-pulse"
    >
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-3 w-24 bg-surface-2 rounded" />
          <div className="h-7 w-40 bg-surface-2 rounded-lg" />
        </div>
        <div className="w-11 h-11 bg-surface-2 rounded-input" />
      </div>
      <div className="h-36 bg-surface-1 rounded-card border border-edge" />
      <SkeletonGrid count={3} />
      <div className="h-44 bg-surface-1 rounded-card border border-edge" />
    </div>
  );
}
