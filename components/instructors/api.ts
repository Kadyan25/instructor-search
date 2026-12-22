import type { ApiError, InstructorDTO } from "@/lib/types";
import type { InstructorInput } from "@/lib/validation";

const NETWORK_ERROR = "Could not reach the server. Check your connection and try again.";
const GENERIC_ERROR = "Something went wrong. Please try again.";

/** Carries the server's field-level errors so forms can show them next to inputs. */
export class ApiFailure extends Error {
  readonly fields: Record<string, string>;

  constructor(message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = "ApiFailure";
    this.fields = fields;
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiFailure ? error.message : GENERIC_ERROR;
}

function isApiError(value: unknown): value is ApiError {
  return typeof value === "object" && value !== null && "error" in value && typeof value.error === "string";
}

async function toFailure(response: Response): Promise<ApiFailure> {
  const body: unknown = await response.json().catch(() => null);
  if (isApiError(body)) return new ApiFailure(body.error, body.fields ?? {});
  return new ApiFailure(GENERIC_ERROR);
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", ...init.headers },
    });
  } catch {
    throw new ApiFailure(NETWORK_ERROR);
  }
  if (!response.ok) throw await toFailure(response);
  return response;
}

// Response bodies come from our own /api routes, which return the shapes below.
export async function fetchInstructors(): Promise<InstructorDTO[]> {
  const response = await call("/api/instructors");
  const body = (await response.json()) as { instructors: InstructorDTO[] };
  return body.instructors;
}

export async function fetchSubjectOptions(): Promise<string[]> {
  const response = await call("/api/options");
  const body = (await response.json()) as { subjects: string[] };
  return body.subjects;
}

export async function saveInstructor(id: string | null, input: InstructorInput): Promise<InstructorDTO> {
  const path = id ? `/api/instructors/${encodeURIComponent(id)}` : "/api/instructors";
  const response = await call(path, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(input),
  });
  const body = (await response.json()) as { instructor: InstructorDTO };
  return body.instructor;
}

export async function deleteInstructor(id: string): Promise<void> {
  await call(`/api/instructors/${encodeURIComponent(id)}`, { method: "DELETE" });
}
