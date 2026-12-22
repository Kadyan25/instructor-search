import type { SearchCriteria, SearchResult } from "@/lib/types";

export const FORM_FIELDS = [
  "subject",
  "grade",
  "day",
  "startTime",
  "endTime",
  "startDate",
  "endDate",
  "city",
  "zip",
] as const;

export type FormFieldName = (typeof FORM_FIELDS)[number];

/** Everything is a string so the inputs stay controlled while the user types. */
export type FormValues = Record<FormFieldName, string>;

export type FormErrors = Partial<Record<FormFieldName, string>>;

/** What the chat search understood, what it could not pin down, and its notes. */
export interface ChatSearchSummary {
  understood: string[];
  missing: string[];
  notes: string[];
}

/** Response of POST /api/chat-search. */
export interface ChatSearchResponse extends ChatSearchSummary {
  results: SearchResult[];
}

/** `chat` is null for form searches, so the summary only appears after a chat search. */
export interface ReadyPayload {
  results: SearchResult[];
  chat: ChatSearchSummary | null;
}

/** The last search that ran, so retry repeats the same kind of search. */
export type LastSearch = { kind: "form"; criteria: SearchCriteria } | { kind: "chat"; text: string };

export type SearchStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | ({ kind: "ready" } & ReadyPayload);

export interface ResultFilters {
  subject: string;
  gradeBand: string;
  tier: string;
  city: string;
}

export type SortKey = "best" | "distance" | "name" | "availability";

export interface SelectOption {
  value: string;
  label: string;
}
