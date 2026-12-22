import { formatBand } from "@/lib/format";
import type { SearchResult } from "@/lib/types";
import { TIER_BADGE_CLASS, TIER_LABELS } from "./constants";
import { ResultSchedule } from "./ResultSchedule";

function LocationBadge({ result }: { result: SearchResult }) {
  return (
    <div className="flex flex-col items-end gap-1 text-right">
      <span
        className={`rounded-full px-2.5 py-1 text-xs font-medium ${TIER_BADGE_CLASS[result.tier]}`}
      >
        {TIER_LABELS[result.tier]}
      </span>
      {result.distanceMiles !== null ? (
        <span className="text-xs text-slate-500">{result.distanceMiles.toFixed(1)} mi away</span>
      ) : null}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-slate-700">{value}</dd>
    </div>
  );
}

export function ResultCard({ result }: { result: SearchResult }) {
  const { instructor } = result;
  return (
    <article className="card space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-slate-900">{instructor.name}</h3>
          <a href={`mailto:${instructor.email}`} className="text-sm text-teal-700 hover:underline">
            {instructor.email}
          </a>
        </div>
        <LocationBadge result={result} />
      </header>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <Detail label="Subjects" value={instructor.subjects.join(", ")} />
        <Detail label="Grades" value={instructor.gradeBands.map(formatBand).join(", ")} />
        <Detail
          label="Address"
          value={`${instructor.street}, ${instructor.city}, ${instructor.state} ${instructor.zip}`}
        />
        <Detail label="Why it matched" value={result.reasons.join("; ")} />
      </dl>
      <ResultSchedule availability={instructor.availability} bookings={instructor.bookings} />
    </article>
  );
}
