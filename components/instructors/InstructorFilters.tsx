import { formatGrade } from "@/lib/format";
import { GRADES, type InstructorDTO } from "@/lib/types";

export const EMPTY_FILTERS = { text: "", subject: "", grade: "", city: "" };
export type Filters = typeof EMPTY_FILTERS;

export function matchesFilters(instructor: InstructorDTO, filters: Filters): boolean {
  const needle = filters.text.trim().toLowerCase();
  const haystack = [instructor.name, instructor.email, instructor.city, ...instructor.subjects];
  const grade = Number(filters.grade);
  return (
    (!needle || haystack.some((value) => value.toLowerCase().includes(needle))) &&
    (!filters.subject || instructor.subjects.includes(filters.subject)) &&
    (!filters.grade ||
      instructor.gradeBands.some((b) => b.minGrade <= grade && grade <= b.maxGrade)) &&
    (!filters.city || instructor.city === filters.city)
  );
}

const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

interface SelectProps {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

function Select({ id, label, value, options, onChange }: SelectProps) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">All</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface Props {
  instructors: InstructorDTO[];
  filters: Filters;
  onChange: (filters: Filters) => void;
}

const asOptions = (values: string[]) => values.map((value) => ({ value, label: value }));

export function InstructorFilters({ instructors, filters, onChange }: Props) {
  const set = (key: keyof Filters) => (value: string) => onChange({ ...filters, [key]: value });
  return (
    <div className="card grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
      <div>
        <label htmlFor="instructor-filter" className="label">
          Name, email, subject or city
        </label>
        <input
          id="instructor-filter"
          type="search"
          className="input"
          value={filters.text}
          onChange={(event) => set("text")(event.target.value)}
        />
      </div>
      <Select
        id="list-subject"
        label="Teaches"
        value={filters.subject}
        options={asOptions(unique(instructors.flatMap((i) => i.subjects)))}
        onChange={set("subject")}
      />
      <Select
        id="list-grade"
        label="For grade"
        value={filters.grade}
        options={GRADES.map((g) => ({ value: String(g), label: formatGrade(g) }))}
        onChange={set("grade")}
      />
      <Select
        id="list-city"
        label="Based in"
        value={filters.city}
        options={asOptions(unique(instructors.map((i) => i.city)))}
        onChange={set("city")}
      />
      <button type="button" className="btn-secondary" onClick={() => onChange(EMPTY_FILTERS)}>
        Reset
      </button>
    </div>
  );
}
