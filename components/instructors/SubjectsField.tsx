"use client";

import { useState, type KeyboardEvent } from "react";
import { FormField, describedBy } from "./FormField";

interface SubjectsFieldProps {
  idPrefix: string;
  choices: string[];
  selected: string[];
  error?: string;
  onChange: (selected: string[]) => void;
  onAddChoice: (subject: string) => void;
}

export function SubjectsField({ idPrefix, choices, selected, error, onChange, onAddChoice }: SubjectsFieldProps) {
  const [pending, setPending] = useState("");
  const newId = `${idPrefix}-new-subject`;

  function toggle(subject: string) {
    onChange(
      selected.includes(subject) ? selected.filter((item) => item !== subject) : [...selected, subject],
    );
  }

  // Reuses an existing subject when the name only differs by case, so "robotics" and "Robotics" do not both appear.
  function addSubject() {
    const name = pending.trim();
    if (!name) return;
    const existing = choices.find((choice) => choice.toLowerCase() === name.toLowerCase()) ?? name;
    if (!choices.includes(existing)) onAddChoice(existing);
    if (!selected.includes(existing)) onChange([...selected, existing]);
    setPending("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    addSubject();
  }

  return (
    <fieldset className="space-y-2" aria-describedby={describedBy(`${idPrefix}-group`, error)}>
      <legend className="label">Subjects</legend>
      <div id={`${idPrefix}-group`} className="grid gap-2 sm:grid-cols-2">
        {choices.map((subject, index) => {
          const id = `${idPrefix}-subject-${index}`;
          return (
            <div key={subject} className="flex items-center gap-2">
              <input
                id={id}
                type="checkbox"
                className="size-4 rounded border-slate-300 text-teal-600"
                checked={selected.includes(subject)}
                onChange={() => toggle(subject)}
              />
              <label htmlFor={id} className="text-sm text-slate-700">
                {subject}
              </label>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1">
          <FormField id={newId} label="New subject">
            <input
              id={newId}
              className="input"
              value={pending}
              placeholder="e.g. Robotics"
              onChange={(event) => setPending(event.target.value)}
              onKeyDown={handleKeyDown}
            />
          </FormField>
        </div>
        <button type="button" className="btn-secondary" onClick={addSubject}>
          Add subject
        </button>
      </div>
      {error && (
        <p className="error" id={describedBy(`${idPrefix}-group`, error)}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
