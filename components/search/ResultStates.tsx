export function IdleState() {
  return (
    <div className="card text-center text-sm text-slate-600">
      Fill in the class requirements and search to see matching instructors.
    </div>
  );
}

export function LoadingState() {
  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <span className="sr-only">Searching for instructors</span>
      {[0, 1].map((index) => (
        <div key={index} className="card animate-pulse space-y-3">
          <div className="h-4 w-1/3 rounded bg-slate-200" />
          <div className="h-3 w-2/3 rounded bg-slate-200" />
          <div className="h-3 w-1/2 rounded bg-slate-200" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="card space-y-3" role="alert">
      <p className="text-sm text-red-700">{message}</p>
      <button type="button" className="btn-secondary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function EmptyState() {
  return (
    <div className="card text-center text-sm text-slate-600">
      No instructor matches this class. Try another time, grade or city.
    </div>
  );
}
