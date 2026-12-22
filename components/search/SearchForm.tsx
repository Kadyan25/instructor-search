import type { FormEvent } from "react";
import { DAY_OPTIONS, GRADE_OPTIONS } from "./constants";
import { InputField, SelectField } from "./Field";
import type { FormErrors, FormFieldName, FormValues, SelectOption } from "./types";

interface SearchFormProps {
  values: FormValues;
  errors: FormErrors;
  subjects: string[];
  subjectsError: string | null;
  loading: boolean;
  onChange: (field: FormFieldName, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

/** Keeps the current subject selectable even when it is not in the loaded list (e.g. set by the describe box). */
function subjectOptions(subjects: string[], current: string): SelectOption[] {
  const list = current !== "" && !subjects.includes(current) ? [...subjects, current] : subjects;
  return list.map((subject) => ({ value: subject, label: subject }));
}

export function SearchForm({
  values,
  errors,
  subjects,
  subjectsError,
  loading,
  onChange,
  onSubmit,
}: SearchFormProps) {
  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-4" aria-labelledby="form-title">
      <h2 id="form-title" className="text-base font-semibold">
        Class requirements
      </h2>
      {subjectsError ? <p className="error">{subjectsError}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          name="subject"
          label="Subject"
          placeholder="Choose a subject"
          options={subjectOptions(subjects, values.subject)}
          value={values.subject}
          error={errors.subject}
          onChange={onChange}
        />
        <SelectField
          name="grade"
          label="Grade"
          placeholder="Choose a grade"
          options={GRADE_OPTIONS}
          value={values.grade}
          error={errors.grade}
          onChange={onChange}
        />
        <SelectField
          name="day"
          label="Weekday"
          placeholder="Choose a day"
          options={DAY_OPTIONS}
          value={values.day}
          error={errors.day}
          onChange={onChange}
        />
        <InputField
          name="startTime"
          label="Start time"
          type="time"
          value={values.startTime}
          error={errors.startTime}
          onChange={onChange}
        />
        <InputField
          name="endTime"
          label="End time"
          type="time"
          value={values.endTime}
          error={errors.endTime}
          onChange={onChange}
        />
        <InputField
          name="startDate"
          label="Start date"
          type="date"
          value={values.startDate}
          error={errors.startDate}
          onChange={onChange}
        />
        <InputField
          name="endDate"
          label="End date"
          type="date"
          value={values.endDate}
          error={errors.endDate}
          onChange={onChange}
        />
        <InputField
          name="city"
          label="School city"
          value={values.city}
          error={errors.city}
          onChange={onChange}
        />
        <InputField
          name="zip"
          label="School ZIP"
          inputMode="numeric"
          maxLength={5}
          value={values.zip}
          error={errors.zip}
          onChange={onChange}
        />
      </div>
      <button type="submit" className="btn w-full sm:w-auto" disabled={loading}>
        {loading ? "Searching..." : "Search instructors"}
      </button>
    </form>
  );
}
