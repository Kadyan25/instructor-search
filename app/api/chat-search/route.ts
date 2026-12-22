import { querySchema } from "@/lib/validation";
import { chatSearch } from "@/services/chat-search";
import { listInstructors, listSubjects } from "@/services/instructors";
import { parseQuery } from "@/services/parse-query";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = querySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Type between 1 and 300 characters" }, { status: 400 });
  }
  try {
    const [instructors, subjects] = await Promise.all([listInstructors(), listSubjects()]);
    return Response.json(chatSearch(instructors, parseQuery(parsed.data.text, subjects)));
  } catch {
    return Response.json({ error: "Search failed. Please try again." }, { status: 500 });
  }
}
