import { fieldErrors, searchSchema } from "@/lib/validation";
import { listInstructors } from "@/services/instructors";
import { matchInstructors } from "@/services/matching";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = searchSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Check the highlighted fields", fields: fieldErrors(parsed.error) },
      { status: 400 },
    );
  }
  try {
    const results = matchInstructors(await listInstructors(), parsed.data);
    return Response.json({ results });
  } catch {
    return Response.json({ error: "Search failed. Please try again." }, { status: 500 });
  }
}
