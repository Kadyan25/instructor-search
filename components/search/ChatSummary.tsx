import type { ChatSearchSummary } from "./types";

/** Shown above chat results only. Keeps the caveat visible so users know to check the form. */
export function ChatSummary({ summary }: { summary: ChatSearchSummary }) {
  const { understood, missing, notes } = summary;
  return (
    <section className="card space-y-3 text-sm text-slate-600">
      {understood.length > 0 ? (
        <div className="space-y-2">
          <p className="font-medium text-slate-800">Understood</p>
          <ul className="flex flex-wrap gap-2" aria-label="Understood from chat search">
            {understood.map((item) => (
              <li
                key={item}
                className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {missing.length > 0 ? <p>Not specified, so any: {missing.join(", ")}</p> : null}
      {notes.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-slate-500">
        (Chat search is not 100% accurate. Use the form to be exact.)
      </p>
    </section>
  );
}
