"use client";

import { useEffect, useRef } from "react";
import { QueryBox } from "./QueryBox";
import { ResultsPanel } from "./ResultsPanel";
import { SearchForm } from "./SearchForm";
import { useSearchPage } from "./use-search-page";

export function SearchPage() {
  const search = useSearchPage();
  const results = useRef<HTMLElement>(null);

  // Below the two-column breakpoint the results sit under the form, out of sight.
  useEffect(() => {
    // Waits for the cards: while loading the page is too short to scroll them to the top.
    if (search.status.kind !== "ready" || window.matchMedia("(min-width: 1024px)").matches) return;
    results.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [search.runId, search.status.kind]);
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Find instructors for a class</h1>
        <p className="text-sm text-slate-600">
          Describe the class or fill in the requirements, then search.
        </p>
      </header>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <aside className="space-y-6">
          <QueryBox
            query={search.query}
            searching={search.status.kind === "loading"}
            onSearchDirectly={search.searchDirectly}
          />
          <SearchForm
            values={search.values}
            errors={search.errors}
            subjects={search.subjects.subjects}
            subjectsError={search.subjects.loadError}
            loading={search.status.kind === "loading"}
            onChange={search.setField}
            onSubmit={search.submit}
          />
        </aside>
        <section ref={results} aria-label="Results" className="min-w-0">
          <ResultsPanel key={search.runId} status={search.status} onRetry={search.retry} />
        </section>
      </div>
    </div>
  );
}
