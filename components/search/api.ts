import type { ParsedQuery, SearchCriteria, SearchResult } from "@/lib/types";
import type { ChatSearchResponse } from "./types";

const FAILED_MESSAGE = "The request failed. Check your connection and try again.";

export class ApiRequestError extends Error {
  readonly fields: Record<string, string>;

  constructor(message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = "ApiRequestError";
    this.fields = fields;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function toStringRecord(value: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "string") out[key] = item;
  }
  return out;
}

function errorFromBody(body: unknown): ApiRequestError {
  if (!isRecord(body) || typeof body.error !== "string") {
    return new ApiRequestError(FAILED_MESSAGE);
  }
  const fields = isRecord(body.fields) ? toStringRecord(body.fields) : {};
  return new ApiRequestError(body.error, fields);
}

async function request(url: string, init?: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ApiRequestError(FAILED_MESSAGE);
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw errorFromBody(body);
  return body;
}

function postJson(url: string, payload: unknown): Promise<unknown> {
  return request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

/** Returns subjects that can be searched for. */
export async function fetchSubjects(): Promise<string[]> {
  const body = await request("/api/options");
  const subjects = isRecord(body) ? body.subjects : undefined;
  if (!isStringArray(subjects)) throw new ApiRequestError(FAILED_MESSAGE);
  return subjects;
}

/** The server returns matches already ordered best location first. */
export async function searchInstructors(criteria: SearchCriteria): Promise<SearchResult[]> {
  const body = await postJson("/api/search", criteria);
  const results = isRecord(body) ? body.results : undefined;
  if (!Array.isArray(results)) throw new ApiRequestError(FAILED_MESSAGE);
  return results as SearchResult[];
}

function parseChatBody(body: unknown): ChatSearchResponse {
  if (!isRecord(body)) throw new ApiRequestError(FAILED_MESSAGE);
  const { results, understood, missing, notes } = body;
  if (
    !Array.isArray(results) ||
    !isStringArray(understood) ||
    !isStringArray(missing) ||
    !isStringArray(notes)
  ) {
    throw new ApiRequestError(FAILED_MESSAGE);
  }
  return { results: results as SearchResult[], understood, missing, notes };
}

/** Free-text search. Results are server ordered, like the form search. */
export async function searchByChat(text: string): Promise<ChatSearchResponse> {
  return parseChatBody(await postJson("/api/chat-search", { text }));
}

export async function parseQuery(text: string): Promise<ParsedQuery> {
  const body = await postJson("/api/parse-query", { text });
  const criteria = isRecord(body) ? body.criteria : undefined;
  const understood = isRecord(body) ? body.understood : undefined;
  if (!isRecord(criteria) || !isStringArray(understood)) {
    throw new ApiRequestError(FAILED_MESSAGE);
  }
  return { criteria: criteria as Partial<SearchCriteria>, understood };
}
