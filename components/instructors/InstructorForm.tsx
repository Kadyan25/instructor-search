import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { InstructorDTO } from "@/lib/types";
import { ApiFailure, errorMessage, saveInstructor } from "./api";
import { AvailabilityField } from "./AvailabilityField";
import { FormField } from "./FormField";
import { GradeBandsField } from "./GradeBandsField";
import { SubjectsField } from "./SubjectsField";
import { errorFor, draftFrom, localErrors, toInput, type InstructorDraft } from "./instructorDraft";

type TextKey = "name" | "email" | "street" | "city" | "zip";

const TEXT_FIELDS: { key: TextKey; label: string; type: "text" | "email" }[] = [
  { key: "name", label: "Name", type: "text" },
  { key: "email", label: "Email", type: "email" },
  { key: "street", label: "Street address", type: "text" },
  { key: "city", label: "City", type: "text" },
  { key: "zip", label: "ZIP code", type: "text" },
];

interface InstructorFormProps {
  initial: InstructorDTO | null;
  options: string[];
  onSaved: (instructor: InstructorDTO) => void;
  onCancel: () => void;
}

function uniqueSorted(values: string[]): string[] {
  return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
}

export function InstructorForm({ initial, options, onSaved, onCancel }: InstructorFormProps) {
  const idPrefix = useId();
  const rootRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<InstructorDraft>(() => draftFrom(initial));
  const [choices, setChoices] = useState<string[]>(() =>
    uniqueSorted([...options, ...(initial?.subjects ?? [])]),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // The form opens above the list, so bring it into view when editing a card further down.
  useEffect(() => {
    rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  function patch(changes: Partial<InstructorDraft>) {
    setDraft((current) => ({ ...current, ...changes }));
  }

  function patchText(key: TextKey, value: string) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function addChoice(subject: string) {
    setChoices((current) => uniqueSorted([...current, subject]));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const blanks = localErrors(draft);
    setFormError(null);
    setErrors(blanks);
    if (Object.keys(blanks).length > 0) return;

    setSaving(true);
    try {
      onSaved(await saveInstructor(initial?.id ?? null, toInput(draft)));
    } catch (error) {
      setErrors(error instanceof ApiFailure ? error.fields : {});
      setFormError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  const title = initial ? `Edit ${initial.name}` : "Add instructor";

  return (
    <form
      ref={rootRef}
      onSubmit={handleSubmit}
      noValidate
      className="card space-y-6"
      aria-labelledby={`${idPrefix}-title`}
    >
      <h2 id={`${idPrefix}-title`} className="text-lg font-semibold">
        {title}
      </h2>
      {formError && (
        <p role="alert" className="error">
          {formError}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {TEXT_FIELDS.map((field) => (
          <FormField key={field.key} id={`${idPrefix}-${field.key}`} label={field.label} error={errors[field.key]}>
            <input
              id={`${idPrefix}-${field.key}`}
              type={field.type}
              className="input"
              value={draft[field.key]}
              onChange={(event) => patchText(field.key, event.target.value)}
            />
          </FormField>
        ))}
        <p className="text-sm text-slate-600 sm:col-span-2">State: CA (all instructors are in California)</p>
      </div>

      <SubjectsField
        idPrefix={`${idPrefix}-subjects`}
        choices={choices}
        selected={draft.subjects}
        error={errorFor(errors, "subjects")}
        onChange={(subjects) => patch({ subjects })}
        onAddChoice={addChoice}
      />
      <GradeBandsField
        idPrefix={`${idPrefix}-bands`}
        bands={draft.gradeBands}
        errors={errors}
        groupError={errors.gradeBands}
        onChange={(gradeBands) => patch({ gradeBands })}
      />
      <AvailabilityField
        idPrefix={`${idPrefix}-availability`}
        rows={draft.availability}
        errors={errors}
        groupError={errors.availability}
        onChange={(availability) => patch({ availability })}
      />

      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn" disabled={saving}>
          {saving ? "Saving…" : "Save instructor"}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      </div>
    </form>
  );
}
