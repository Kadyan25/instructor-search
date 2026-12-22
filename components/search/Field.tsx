import type { FormFieldName, SelectOption } from "./types";

interface FieldBaseProps {
  name: FormFieldName;
  label: string;
  value: string;
  error?: string;
  onChange: (name: FormFieldName, value: string) => void;
}

interface InputFieldProps extends FieldBaseProps {
  type?: "text" | "time" | "date";
  inputMode?: "numeric";
  maxLength?: number;
}

interface SelectFieldProps extends FieldBaseProps {
  options: SelectOption[];
  placeholder: string;
}

function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="error">
      {message}
    </p>
  );
}

export function InputField({ name, label, value, error, onChange, ...input }: InputFieldProps) {
  const errorId = `${name}-error`;
  return (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      <input
        id={name}
        name={name}
        className="input"
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(name, event.target.value)}
        {...input}
      />
      <ErrorText id={errorId} message={error} />
    </div>
  );
}

export function SelectField({
  name,
  label,
  value,
  error,
  onChange,
  options,
  placeholder,
}: SelectFieldProps) {
  const errorId = `${name}-error`;
  return (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      <select
        id={name}
        name={name}
        className="input"
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(name, event.target.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ErrorText id={errorId} message={error} />
    </div>
  );
}
