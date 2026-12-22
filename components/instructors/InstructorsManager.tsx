"use client";

import { useState } from "react";
import type { InstructorDTO } from "@/lib/types";
import { deleteInstructor, errorMessage } from "./api";
import { InstructorForm } from "./InstructorForm";
import { InstructorList } from "./InstructorList";
import { useInstructorData, type LoadStatus } from "./useInstructorData";

/** null: form closed. "new": blank form. An instructor: editing that record. */
type EditTarget = null | "new" | InstructorDTO;

export function InstructorsManager() {
  const data = useInstructorData();
  const [editing, setEditing] = useState<EditTarget>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  function handleSaved(saved: InstructorDTO) {
    data.upsert(saved);
    setEditing(null);
  }

  async function handleDelete(instructor: InstructorDTO) {
    if (!window.confirm(`Delete ${instructor.name}? This cannot be undone.`)) return;
    setBusyId(instructor.id);
    setActionError(null);
    try {
      await deleteInstructor(instructor.id);
      data.removeById(instructor.id);
      if (editing !== null && editing !== "new" && editing.id === instructor.id) setEditing(null);
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">Instructors</h1>
        <button
          type="button"
          className="btn"
          onClick={() => setEditing("new")}
          disabled={data.status !== "ready"}
        >
          Add instructor
        </button>
      </header>

      {actionError && (
        <p role="alert" className="error">
          {actionError}
        </p>
      )}

      {editing !== null && (
        <InstructorForm
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? null : editing}
          options={data.subjects}
          onSaved={handleSaved}
          onCancel={() => setEditing(null)}
        />
      )}

      <Content
        status={data.status}
        loadError={data.loadError}
        onRetry={data.reload}
        instructors={data.instructors}
        busyId={busyId}
        onEdit={setEditing}
        onDelete={handleDelete}
      />
    </div>
  );
}

interface ContentProps {
  status: LoadStatus;
  loadError: string | null;
  onRetry: () => void;
  instructors: InstructorDTO[];
  busyId: string | null;
  onEdit: (instructor: InstructorDTO) => void;
  onDelete: (instructor: InstructorDTO) => void;
}

function Content({ status, loadError, onRetry, instructors, busyId, onEdit, onDelete }: ContentProps) {
  if (status === "loading") {
    return <p className="text-slate-600">Loading instructors…</p>;
  }
  if (status === "failed") {
    return (
      <div className="card space-y-3">
        <p role="alert" className="error">
          {loadError}
        </p>
        <button type="button" className="btn-secondary" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }
  return (
    <InstructorList instructors={instructors} busyId={busyId} onEdit={onEdit} onDelete={onDelete} />
  );
}
