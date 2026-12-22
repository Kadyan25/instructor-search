import { ErrorState, IdleState, LoadingState } from "./ResultStates";
import { ReadyResults } from "./ReadyResults";
import type { SearchStatus } from "./types";

export function ResultsPanel({ status, onRetry }: { status: SearchStatus; onRetry: () => void }) {
  switch (status.kind) {
    case "loading":
      return <LoadingState />;
    case "error":
      return <ErrorState message={status.message} onRetry={onRetry} />;
    case "ready":
      return <ReadyResults results={status.results} chat={status.chat} />;
    default:
      return <IdleState />;
  }
}
