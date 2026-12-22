import type { ReactNode } from "react";

export function errorId(id: string): string {
  return `${id}-error`;
}

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  /** Keeps the label for screen readers only, for compact rows. */
  hideLabel?: boolean;
  children: ReactNode;
}

/** Wraps one input with its label and error. The child input must use the same `id`. */
export function FormField({ id, label, error, hideLabel = false, children }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={hideLabel ? "sr-only" : "label"}>
        {label}
      </label>
      {children}
      {error && (
        <p id={errorId(id)} className="error">
          {error}
        </p>
      )}
    </div>
  );
}

export function describedBy(id: string, error?: string): string | undefined {
  return error ? errorId(id) : undefined;
}
