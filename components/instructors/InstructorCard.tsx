import type { InstructorDTO } from "@/lib/types";
import { formatBand } from "@/lib/format";
import { InstructorSchedule } from "./InstructorSchedule";

interface InstructorCardProps {
  instructor: InstructorDTO;
  busy: boolean;
  onEdit: (instructor: InstructorDTO) => void;
  onDelete: (instructor: InstructorDTO) => void;
}

export function InstructorCard({ instructor, busy, onEdit, onDelete }: InstructorCardProps) {
  return (
    <article className="card flex h-full flex-col gap-4" aria-busy={busy}>
      <header className="space-y-1">
        <h3 className="text-base font-semibold text-slate-900">{instructor.name}</h3>
        <p className="text-sm text-slate-600">{instructor.email}</p>
        <p className="text-sm text-slate-600">
          {instructor.street}, {instructor.city}, {instructor.state} {instructor.zip}
        </p>
      </header>

      <dl className="grid gap-2 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="font-medium text-slate-700">Subjects</dt>
        <dd className="text-slate-600">{instructor.subjects.join(", ") || "None"}</dd>
        <dt className="font-medium text-slate-700">Grades</dt>
        <dd className="text-slate-600">
          {instructor.gradeBands.map((band) => formatBand(band)).join(", ") || "None"}
        </dd>
      </dl>

      <InstructorSchedule availability={instructor.availability} bookings={instructor.bookings} />

      <div className="mt-auto flex gap-3 pt-2">
        <button type="button" className="btn-secondary" onClick={() => onEdit(instructor)} disabled={busy}>
          Edit
        </button>
        <button
          type="button"
          className="btn-secondary text-red-600 hover:bg-red-50"
          onClick={() => onDelete(instructor)}
          disabled={busy}
        >
          {busy ? "Deleting…" : "Delete"}
        </button>
      </div>
    </article>
  );
}
