import { apiErrorResponse } from "@/lib/api";
import { listSubjects } from "@/services/instructors";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const subjects = await listSubjects();
    return Response.json({ subjects });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
