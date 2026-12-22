import { SORT_OPTIONS, TIER_OPTIONS } from "./constants";
import type { Facets } from "./results-view";
import type { ResultFilters, SelectOption, SortKey } from "./types";

interface ResultsToolbarProps {
  sort: SortKey;
  onSortChange: (sort: SortKey) => void;
  filters: ResultFilters;
  facets: Facets;
  shown: number;
  total: number;
  onFilterChange: (key: keyof ResultFilters, value: string) => void;
  onClear: () => void;
}

function isSortKey(value: string): value is SortKey {
  return SORT_OPTIONS.some((option) => option.value === value);
}

function toOptions(values: string[]): SelectOption[] {
  return values.map((value) => ({ value, label: value }));
}

function FilterSelect({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <select
        id={id}
        className="input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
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

export function ResultsToolbar({
  sort,
  onSortChange,
  filters,
  facets,
  shown,
  total,
  onFilterChange,
  onClear,
}: ResultsToolbarProps) {
  const filtersActive = Object.values(filters).some((value) => value !== "");
  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-full sm:w-56">
          <label htmlFor="sort" className="label">
            Sort by
          </label>
          <select
            id="sort"
            className="input"
            value={sort}
            onChange={(event) => {
              if (isSortKey(event.target.value)) onSortChange(event.target.value);
            }}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <p className="text-sm text-slate-600" aria-live="polite">
          Showing {shown} of {total}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <FilterSelect
          id="filter-subject"
          label="Subject"
          value={filters.subject}
          options={toOptions(facets.subjects)}
          onChange={(value) => onFilterChange("subject", value)}
        />
        <FilterSelect
          id="filter-grade"
          label="Grade band"
          value={filters.gradeBand}
          options={toOptions(facets.gradeBands)}
          onChange={(value) => onFilterChange("gradeBand", value)}
        />
        <FilterSelect
          id="filter-tier"
          label="Location"
          value={filters.tier}
          options={TIER_OPTIONS.filter((option) => facets.tiers.some((tier) => tier === option.value))}
          onChange={(value) => onFilterChange("tier", value)}
        />
        <FilterSelect
          id="filter-city"
          label="City"
          value={filters.city}
          options={toOptions(facets.cities)}
          onChange={(value) => onFilterChange("city", value)}
        />
      </div>
      <button type="button" className="btn-secondary" onClick={onClear} disabled={!filtersActive}>
        Clear filters
      </button>
    </div>
  );
}
