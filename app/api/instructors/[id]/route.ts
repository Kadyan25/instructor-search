import { z } from "zod";
import { apiErrorResponse, jsonError, parseBody } from "@/lib/api";
import { instructorSchema } from "@/lib/validation";
import { deleteInstructor, getInstructor, updateInstructor } from "@/services/instructors";

export const dynamic = "force-dynamic";

const idSchema = z.string().trim().min(1).max(64);

type RouteContext = { params: Promise<{ id: string }> };

async function readId(context: RouteContext): Promise<string | null> {
  const { id } = await context.params;
  const parsed = idSchema.safeParse(id);
  return parsed.success ? parsed.data : null;
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  const id = await readId(context);
  if (!id) return jsonError(400, "Invalid instructor id");
  try {
    const instructor = await getInstructor(id);
    if (!instructor) return jsonError(404, "Not found");
    return Response.json({ instructor });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function PUT(request: Request, context: RouteContext): Promise<Response> {
  const id = await readId(context);
  if (!id) return jsonError(400, "Invalid instructor id");
  const parsed = await parseBody(request, instructorSchema);
  if (!parsed.ok) return parsed.response;
  try {
    const instructor = await updateInstructor(id, parsed.data);
    return Response.json({ instructor });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext): Promise<Response> {
  const id = await readId(context);
  if (!id) return jsonError(400, "Invalid instructor id");
  try {
    await deleteInstructor(id);
    return new Response(null, { status: 204 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
