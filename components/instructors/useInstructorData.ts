import { useCallback, useEffect, useState } from "react";
import type { InstructorDTO } from "@/lib/types";
import { errorMessage, fetchInstructors, fetchSubjectOptions } from "./api";

export type LoadStatus = "loading" | "ready" | "failed";

export function useInstructorData() {
  const [instructors, setInstructors] = useState<InstructorDTO[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    Promise.all([fetchInstructors(), fetchSubjectOptions()])
      .then(([list, options]) => {
        setInstructors(list);
        setSubjects(options);
        setStatus("ready");
      })
      .catch((error: unknown) => {
        setLoadError(errorMessage(error));
        setStatus("failed");
      });
  }, [attempt]);

  const reload = useCallback(() => {
    setStatus("loading");
    setLoadError(null);
    setAttempt((current) => current + 1);
  }, []);

  const upsert = useCallback((saved: InstructorDTO) => {
    setInstructors((current) =>
      current.some((item) => item.id === saved.id)
        ? current.map((item) => (item.id === saved.id ? saved : item))
        : [...current, saved],
    );
  }, []);

  const removeById = useCallback((id: string) => {
    setInstructors((current) => current.filter((item) => item.id !== id));
  }, []);

  return { instructors, subjects, status, loadError, reload, upsert, removeById };
}
