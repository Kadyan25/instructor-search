import { useEffect, useState } from "react";
import { fetchSubjects } from "./api";

export function useSubjects() {
  const [subjects, setSubjects] = useState<string[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchSubjects()
      .then((list) => {
        if (active) setSubjects(list);
      })
      .catch(() => {
        if (active) setLoadError("Subjects could not be loaded.");
      });
    return () => {
      active = false;
    };
  }, []);

  return { subjects, loadError };
}
