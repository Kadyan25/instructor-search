"use client";

import { useState } from "react";
import type { InstructorDTO } from "@/lib/types";
import { InstructorCard } from "./InstructorCard";
import { EMPTY_FILTERS, InstructorFilters, matchesFilters } from "./InstructorFilters";

interface InstructorListProps {
  instructors: InstructorDTO[];
  busyId: string | null;
  onEdit: (instructor: InstructorDTO) => void;
  onDelete: (instructor: InstructorDTO) => void;
}

function byName(a: InstructorDTO, b: InstructorDTO): number {
  return a.name.localeCompare(b.name);
}

export function InstructorList({ instructors, busyId, onEdit, onDelete }: InstructorListProps) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const visible = instructors.filter((item) => matchesFilters(item, filters)).sort(byName);

  return (
    <section className="space-y-4" aria-label="Instructors">
      <InstructorFilters instructors={instructors} filters={filters} onChange={setFilters} />
      <p className="text-sm text-slate-600" aria-live="polite">
        Showing {visible.length} of {instructors.length}
      </p>

      {instructors.length === 0 && (
        <p className="text-slate-600">No instructors yet. Add the first one above.</p>
      )}
      {instructors.length > 0 && visible.length === 0 && (
        <p className="text-slate-600">No instructors match these filters.</p>
      )}

      <ul className="grid gap-4 md:grid-cols-2">
        {visible.map((instructor) => (
          <li key={instructor.id}>
            <InstructorCard
              instructor={instructor}
              busy={busyId === instructor.id}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
