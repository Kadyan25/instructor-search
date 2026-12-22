import { useMemo, useState } from "react";
import type { SearchResult } from "@/lib/types";
import { ChatSummary } from "./ChatSummary";
import { EmptyState } from "./ResultStates";
import { ResultCard } from "./ResultCard";
import { ResultsToolbar } from "./ResultsToolbar";
import { NO_FILTERS, buildFacets, filterResults, sortResults } from "./results-view";
import type { ChatSearchSummary, ResultFilters, SortKey } from "./types";

interface ReadyResultsProps {
  results: SearchResult[];
  chat: ChatSearchSummary | null;
}

/** Sort and filter run on the client over the results the server already returned. */
export function ReadyResults({ results, chat }: ReadyResultsProps) {
  const [sort, setSort] = useState<SortKey>("best");
  const [filters, setFilters] = useState<ResultFilters>(NO_FILTERS);
  const facets = useMemo(() => buildFacets(results), [results]);
  const visible = useMemo(
    () => sortResults(filterResults(results, filters), sort),
    [results, filters, sort],
  );

  return (
    <div className="space-y-4">
      {chat ? <ChatSummary summary={chat} /> : null}
      {results.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <ResultsToolbar
            sort={sort}
            onSortChange={setSort}
            filters={filters}
            facets={facets}
            shown={visible.length}
            total={results.length}
            onFilterChange={(key, value) => setFilters((previous) => ({ ...previous, [key]: value }))}
            onClear={() => setFilters(NO_FILTERS)}
          />
          {visible.length === 0 ? (
            <div className="card text-sm text-slate-600">No instructors match these filters.</div>
          ) : (
            visible.map((result) => <ResultCard key={result.instructor.id} result={result} />)
          )}
        </>
      )}
    </div>
  );
}
