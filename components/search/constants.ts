import { formatGrade } from "@/lib/format";
import { DAYS, GRADES, type LocationTier } from "@/lib/types";
import type { SelectOption, SortKey } from "./types";

export const TIER_LABELS: Record<LocationTier, string> = {
  zip: "Same ZIP",
  city: "Same city",
  nearby: "Nearby",
  other: "Other area",
  any: "Location not given",
};

/** Colours signal how close the instructor is, so they stay distinct from each other. */
export const TIER_BADGE_CLASS: Record<LocationTier, string> = {
  zip: "bg-emerald-100 text-emerald-800",
  city: "bg-sky-100 text-sky-800",
  nearby: "bg-amber-100 text-amber-800",
  other: "bg-slate-100 text-slate-700",
  any: "bg-slate-100 text-slate-700",
};

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "best", label: "Best match" },
  { value: "distance", label: "Distance" },
  { value: "name", label: "Name (A-Z)" },
  { value: "availability", label: "Most availability" },
];

export const GRADE_OPTIONS: SelectOption[] = GRADES.map((grade) => ({
  value: String(grade),
  label: formatGrade(grade),
}));

export const DAY_OPTIONS: SelectOption[] = DAYS.map((day) => ({ value: day, label: day }));

export const TIER_OPTIONS: SelectOption[] = (
  ["zip", "city", "nearby", "other"] as const
).map((tier) => ({ value: tier, label: TIER_LABELS[tier] }));
