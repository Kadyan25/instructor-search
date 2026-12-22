import { Prisma } from "@prisma/client";
import { z } from "zod";
import type { ApiError } from "./types";
import { fieldErrors } from "./validation";

export type ParseResult<T> = { ok: true; data: T } | { ok: false; response: Response };

export function jsonError(status: number, error: string, fields?: Record<string, string>): Response {
  const body: ApiError = fields ? { error, fields } : { error };
  return Response.json(body, { status });
}

/** Maps known failures to clear status codes. Anything unexpected is a generic 500. */
export function apiErrorResponse(error: unknown): Response {
  if (error instanceof z.ZodError) {
    return jsonError(400, "Invalid input", fieldErrors(error));
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return jsonError(409, "That email is already in use");
    if (error.code === "P2025") return jsonError(404, "Not found");
  }
  // Only the error class is logged. Messages and stacks can carry request data.
  console.error("api request failed:", error instanceof Error ? error.name : "unknown");
  return jsonError(500, "Something went wrong");
}

/** Reads and validates a JSON body. Malformed JSON is a 400, not a 500. */
export async function parseBody<T>(request: Request, schema: z.ZodType<T>): Promise<ParseResult<T>> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return { ok: false, response: jsonError(400, "Request body must be valid JSON") };
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    return { ok: false, response: apiErrorResponse(result.error) };
  }
  return { ok: true, data: result.data };
}
