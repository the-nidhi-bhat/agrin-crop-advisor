import type { ReactNode } from 'react';

/** Shared class string for text inputs and selects. */
export const controlClass =
  'w-full min-h-12 rounded-control border border-line bg-surface px-4 text-base text-ink placeholder:text-muted/70';

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p id={htmlFor + "-error"} role="alert" className="text-sm font-medium text-danger">{error}</p>
      ) : hint ? (
        <p className="text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}