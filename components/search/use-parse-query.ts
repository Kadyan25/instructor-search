import { useState, type FormEvent } from "react";
import type { SearchCriteria } from "@/lib/types";
import { ApiRequestError, parseQuery } from "./api";

const GENERIC_ERROR = "The description could not be read. Try again or fill in the form.";

type ParseStatus = "idle" | "loading" | "done" | "error";

export function useParseQuery(onParsed: (criteria: Partial<SearchCriteria>) => void) {
  const [text, setText] = useState("");
  const [understood, setUnderstood] = useState<string[]>([]);
  const [status, setStatus] = useState<ParseStatus>("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (trimmed === "") return;

    setStatus("loading");
    try {
      const parsed = await parseQuery(trimmed);
      onParsed(parsed.criteria);
      setUnderstood(parsed.understood);
      setStatus("done");
    } catch (error) {
      setUnderstood([]);
      setMessage(error instanceof ApiRequestError ? error.message : GENERIC_ERROR);
      setStatus("error");
    }
  }

  return { text, setText, understood, status, message, submit };
}

export type QueryState = ReturnType<typeof useParseQuery>;
