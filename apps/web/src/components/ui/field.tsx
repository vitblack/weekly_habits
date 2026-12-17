import { useId, type ReactElement, cloneElement } from 'react';
import { translateMessage, useT } from '@/i18n';

interface FieldProps {
  label: string;
  hint?: string;
  error?: string | undefined;
  children: ReactElement<{ id?: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }>;
}

/** A label, a control, and its hint or error, wired up for screen readers. */
export function Field({ label, hint, error, children }: FieldProps) {
  const t = useT();
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ? translateMessage(error, t) : hint;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold text-ink-soft">
        {label}
      </label>
      {cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': message ? messageId : undefined,
      })}
      {message && (
        <p id={messageId} className={error ? 'text-sm text-danger-500' : 'text-sm text-ink-muted'}>
          {message}
        </p>
      )}
    </div>
  );
}
