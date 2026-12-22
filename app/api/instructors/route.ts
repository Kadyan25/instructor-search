import { apiErrorResponse, parseBody } from "@/lib/api";
import { instructorSchema } from "@/lib/validation";
import { createInstructor, listInstructors } from "@/services/instructors";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const instructors = await listInstructors();
    return Response.json({ instructors });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  const parsed = await parseBody(request, instructorSchema);
  if (!parsed.ok) return parsed.response;
  try {
    const instructor = await createInstructor(parsed.data);
    return Response.json({ instructor }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
