import { GRADES, type GradeBandDTO } from "@/lib/types";
import { formatGrade } from "@/lib/format";
import { EMPTY_BAND } from "./instructorDraft";
import { FormField, describedBy } from "./FormField";

interface GradeBandsFieldProps {
  idPrefix: string;
  bands: GradeBandDTO[];
  errors: Record<string, string>;
  groupError?: string;
  onChange: (bands: GradeBandDTO[]) => void;
}

export function GradeBandsField({ idPrefix, bands, errors, groupError, onChange }: GradeBandsFieldProps) {
  function update(index: number, changes: Partial<GradeBandDTO>) {
    onChange(bands.map((band, position) => (position === index ? { ...band, ...changes } : band)));
  }

  function remove(index: number) {
    onChange(bands.filter((_, position) => position !== index));
  }

  return (
    <fieldset className="space-y-3" aria-describedby={describedBy(`${idPrefix}-bands`, groupError)}>
      <legend className="label">Grade bands</legend>
      {bands.map((band, index) => (
        <BandRow
          key={index}
          idPrefix={`${idPrefix}-band-${index}`}
          index={index}
          band={band}
          errors={errors}
          onUpdate={(changes) => update(index, changes)}
          onRemove={() => remove(index)}
        />
      ))}
      <button type="button" className="btn-secondary" onClick={() => onChange([...bands, { ...EMPTY_BAND }])}>
        Add grade band
      </button>
      {groupError && (
        <p className="error" id={describedBy(`${idPrefix}-bands`, groupError)}>
          {groupError}
        </p>
      )}
    </fieldset>
  );
}

interface BandRowProps {
  idPrefix: string;
  index: number;
  band: GradeBandDTO;
  errors: Record<string, string>;
  onUpdate: (changes: Partial<GradeBandDTO>) => void;
  onRemove: () => void;
}

function BandRow({ idPrefix, index, band, errors, onUpdate, onRemove }: BandRowProps) {
  const minId = `${idPrefix}-min`;
  const maxId = `${idPrefix}-max`;
  const minError = errors[`gradeBands.${index}.minGrade`];
  const maxError = errors[`gradeBands.${index}.maxGrade`];

  return (
    <div className="grid grid-cols-[1fr_1fr_auto] items-start gap-3">
      <FormField id={minId} label="Lowest grade" error={minError}>
        <select
          id={minId}
          className="input"
          value={band.minGrade}
          aria-describedby={describedBy(minId, minError)}
          onChange={(event) => onUpdate({ minGrade: Number(event.target.value) })}
        >
          {GRADES.map((grade) => (
            <option key={grade} value={grade}>
              {formatGrade(grade)}
            </option>
          ))}
        </select>
      </FormField>
      <FormField id={maxId} label="Highest grade" error={maxError}>
        <select
          id={maxId}
          className="input"
          value={band.maxGrade}
          aria-describedby={describedBy(maxId, maxError)}
          onChange={(event) => onUpdate({ maxGrade: Number(event.target.value) })}
        >
          {GRADES.map((grade) => (
            <option key={grade} value={grade}>
              {formatGrade(grade)}
            </option>
          ))}
        </select>
      </FormField>
      <button type="button" className="btn-secondary mt-6" onClick={onRemove} aria-label={`Remove grade band ${index + 1}`}>
        Remove
      </button>
    </div>
  );
}
