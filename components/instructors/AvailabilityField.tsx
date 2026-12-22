import { DAYS } from "@/lib/types";
import { EMPTY_WINDOW, type AvailabilityRow } from "./instructorDraft";
import { FormField, describedBy } from "./FormField";

interface AvailabilityFieldProps {
  idPrefix: string;
  rows: AvailabilityRow[];
  errors: Record<string, string>;
  groupError?: string;
  onChange: (rows: AvailabilityRow[]) => void;
}

export function AvailabilityField({ idPrefix, rows, errors, groupError, onChange }: AvailabilityFieldProps) {
  function update(index: number, changes: Partial<AvailabilityRow>) {
    onChange(rows.map((row, position) => (position === index ? { ...row, ...changes } : row)));
  }

  function remove(index: number) {
    onChange(rows.filter((_, position) => position !== index));
  }

  return (
    <fieldset className="space-y-3" aria-describedby={describedBy(`${idPrefix}-slots`, groupError)}>
      <legend className="label">Availability</legend>
      {rows.map((row, index) => (
        <AvailabilityRowFields
          key={index}
          idPrefix={`${idPrefix}-slot-${index}`}
          index={index}
          row={row}
          errors={errors}
          onUpdate={(changes) => update(index, changes)}
          onRemove={() => remove(index)}
        />
      ))}
      <button type="button" className="btn-secondary" onClick={() => onChange([...rows, { ...EMPTY_WINDOW }])}>
        Add availability
      </button>
      {groupError && (
        <p className="error" id={describedBy(`${idPrefix}-slots`, groupError)}>
          {groupError}
        </p>
      )}
    </fieldset>
  );
}

interface AvailabilityRowFieldsProps {
  idPrefix: string;
  index: number;
  row: AvailabilityRow;
  errors: Record<string, string>;
  onUpdate: (changes: Partial<AvailabilityRow>) => void;
  onRemove: () => void;
}

function AvailabilityRowFields({ idPrefix, index, row, errors, onUpdate, onRemove }: AvailabilityRowFieldsProps) {
  const dayId = `${idPrefix}-day`;
  const startId = `${idPrefix}-start`;
  const endId = `${idPrefix}-end`;
  const dayError = errors[`availability.${index}.day`];
  const startError = errors[`availability.${index}.startMinute`];
  const endError = errors[`availability.${index}.endMinute`];

  return (
    <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
      <FormField id={dayId} label="Day" error={dayError}>
        <select
          id={dayId}
          className="input"
          value={row.day}
          aria-describedby={describedBy(dayId, dayError)}
          onChange={(event) => {
            const day = DAYS.find((option) => option === event.target.value);
            if (day) onUpdate({ day });
          }}
        >
          {DAYS.map((day) => (
            <option key={day} value={day}>
              {day}
            </option>
          ))}
        </select>
      </FormField>
      <FormField id={startId} label="Start time" error={startError}>
        <input
          id={startId}
          type="time"
          className="input"
          value={row.start}
          aria-describedby={describedBy(startId, startError)}
          onChange={(event) => onUpdate({ start: event.target.value })}
        />
      </FormField>
      <FormField id={endId} label="End time" error={endError}>
        <input
          id={endId}
          type="time"
          className="input"
          value={row.end}
          aria-describedby={describedBy(endId, endError)}
          onChange={(event) => onUpdate({ end: event.target.value })}
        />
      </FormField>
      <button
        type="button"
        className="btn-secondary col-span-2 sm:col-span-1 sm:mt-6"
        onClick={onRemove}
        aria-label={`Remove availability ${index + 1}`}
      >
        Remove
      </button>
    </div>
  );
}
