import { useCallback, useRef, useState, type FormEvent } from "react";
import { ApiRequestError, searchByChat, searchInstructors } from "./api";
import { useParseQuery } from "./use-parse-query";
import { useSubjects } from "./use-subjects";
import {
  EMPTY_FORM,
  applyParsedCriteria,
  toFormErrors,
  validateForm,
  withoutError,
} from "./form-model";
import type {
  FormErrors,
  FormFieldName,
  FormValues,
  LastSearch,
  ReadyPayload,
  SearchStatus,
} from "./types";

const GENERIC_ERROR = "The search failed. Check your connection and try again.";

async function loadResults(search: LastSearch): Promise<ReadyPayload> {
  if (search.kind === "form") {
    return { results: await searchInstructors(search.criteria), chat: null };
  }
  const response = await searchByChat(search.text);
  return {
    results: response.results,
    chat: { understood: response.understood, missing: response.missing, notes: response.notes },
  };
}

export function useSearchPage() {
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<SearchStatus>({ kind: "idle" });
  /** Bumped on each new search so the results panel resets its sort and filters. */
  const [runId, setRunId] = useState(0);
  const lastSearch = useRef<LastSearch | null>(null);

  const subjects = useSubjects();
  const query = useParseQuery((criteria) =>
    setValues((previous) => applyParsedCriteria(previous, criteria)),
  );

  const runSearch = useCallback(async (search: LastSearch) => {
    lastSearch.current = search;
    setStatus({ kind: "loading" });
    try {
      const payload = await loadResults(search);
      setStatus({ kind: "ready", ...payload });
    } catch (error) {
      // Only form searches map server field errors onto the form.
      if (search.kind === "form" && error instanceof ApiRequestError && Object.keys(error.fields).length > 0) {
        setErrors(toFormErrors(error.fields));
        setStatus({ kind: "idle" });
        return;
      }
      setStatus({
        kind: "error",
        message: error instanceof ApiRequestError ? error.message : GENERIC_ERROR,
      });
    }
  }, []);

  const setField = useCallback((field: FormFieldName, value: string) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => withoutError(previous, field));
  }, []);

  const submit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const check = validateForm(values);
      if (!check.ok) {
        setErrors(check.errors);
        return;
      }
      setErrors({});
      setRunId((id) => id + 1);
      void runSearch({ kind: "form", criteria: check.criteria });
    },
    [values, runSearch],
  );

  /** Skips the form entirely: no fill, no validation. */
  const searchDirectly = useCallback(() => {
    const text = query.text.trim();
    if (text === "") return;
    setRunId((id) => id + 1);
    void runSearch({ kind: "chat", text });
  }, [query.text, runSearch]);

  const retry = useCallback(() => {
    if (lastSearch.current) void runSearch(lastSearch.current);
  }, [runSearch]);

  return {
    values,
    errors,
    status,
    runId,
    subjects,
    query,
    setField,
    submit,
    searchDirectly,
    retry,
  };
}
