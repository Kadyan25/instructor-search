import { querySchema } from "@/lib/validation";
import { listSubjects } from "@/services/instructors";
import { parseQuery } from "@/services/parse-query";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = querySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Type between 1 and 300 characters" }, { status: 400 });
  }
  try {
    return Response.json(parseQuery(parsed.data.text, await listSubjects()));
  } catch {
    return Response.json({ error: "Could not read that. Please try again." }, { status: 500 });
  }
}
