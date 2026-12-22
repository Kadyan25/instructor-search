import type { QueryState } from "./use-parse-query";

const EXAMPLES = ["Robotics grade 5 Monday 2-3pm Sacramento", "Coding 10th grade Tuesday at 2pm"];

interface QueryBoxProps {
  query: QueryState;
  /** True while a chat or form search is in flight, so the buttons stay off until it settles. */
  searching: boolean;
  onSearchDirectly: () => void;
}

export function QueryBox({ query, searching, onSearchDirectly }: QueryBoxProps) {
  const parsing = query.status === "loading";
  const empty = query.text.trim() === "";
  const disabled = parsing || searching || empty;
  return (
    <form onSubmit={query.submit} noValidate className="card space-y-3" aria-labelledby="query-title">
      <h2 id="query-title" className="text-base font-semibold">
        Quick fill
      </h2>
      <label htmlFor="class-description" className="label">
        Describe the class
      </label>
      <textarea
        id="class-description"
        name="description"
        className="input"
        rows={2}
        placeholder="e.g. robotics for 5th grade monday 2pm in sacramento"
        value={query.text}
        onChange={(event) => query.setText(event.target.value)}
      />
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => query.setText(example)}
            className="rounded-full border border-slate-300 px-3 py-1 text-left text-xs text-slate-600 hover:border-teal-600 hover:text-teal-800"
          >
            {example}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn" onClick={onSearchDirectly} disabled={disabled}>
          Search directly
        </button>
        <span className="text-xs text-slate-500">(not 100% accurate)</span>
      </div>
      <button type="submit" className="btn-secondary w-full" disabled={disabled}>
        {parsing ? "Reading..." : "Fill form from description"}
      </button>
      {query.status === "error" ? <p className="error">{query.message}</p> : null}
      {query.status === "done" && query.understood.length === 0 ? (
        <p className="text-sm text-slate-600">Nothing recognised. Fill in the form below.</p>
      ) : null}
      {query.understood.length > 0 ? (
        <p className="text-sm text-slate-600">Check the form below, then search.</p>
      ) : null}
      {query.understood.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Recognised from description">
          {query.understood.map((item) => (
            <li
              key={item}
              className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800"
            >
              {item}
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
