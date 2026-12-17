import { Check, Delete } from 'lucide-react';
import { useEffect } from 'react';
import { cn } from '@/lib/cn';
import { useT } from '@/i18n';

interface PinPadProps {
  value: string;
  onChange(value: string): void;
  onSubmit(): void;
  maxLength?: number;
  minLength?: number;
  disabled?: boolean;
  error?: boolean;
}

/** Big phone-style keypad; also accepts the keyboard's digits, Backspace and Enter. */
export function PinPad({
  value,
  onChange,
  onSubmit,
  maxLength = 6,
  minLength = 4,
  disabled,
  error,
}: PinPadProps) {
  const t = useT();
  const press = (digit: string) => {
    if (!disabled && value.length < maxLength) onChange(value + digit);
  };
  const back = () => !disabled && onChange(value.slice(0, -1));
  const canSubmit = value.length >= minLength && !disabled;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') back();
      else if (e.key === 'Enter' && canSubmit) onSubmit();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const key =
    'flex h-16 items-center justify-center rounded-2xl text-2xl font-extrabold transition-transform active:scale-95 disabled:opacity-40';

  return (
    <div className="flex flex-col items-center gap-6">
      <div
        className={cn('flex h-6 items-center gap-3', error && 'animate-[shake_0.3s]')}
        role="status"
        aria-label={t.auth.pinEntered(value.length)}
      >
        {Array.from({ length: Math.max(minLength, value.length) }, (_, i) => (
          <span
            key={i}
            className={cn(
              'size-4 rounded-full border-2 transition-colors',
              i < value.length ? 'border-brand-500 bg-brand-500' : 'border-line-strong',
              error && 'border-danger-500 bg-danger-500',
            )}
          />
        ))}
      </div>
      <div className="grid w-full max-w-72 grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            className={cn(key, 'bg-canvas hover:bg-brand-50')}
            onClick={() => press(d)}
            disabled={disabled}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          className={cn(key, 'text-ink-soft hover:bg-canvas')}
          onClick={back}
          disabled={disabled}
          aria-label={t.auth.pinDelete}
        >
          <Delete className="size-6" aria-hidden />
        </button>
        <button
          type="button"
          className={cn(key, 'bg-canvas hover:bg-brand-50')}
          onClick={() => press('0')}
          disabled={disabled}
        >
          0
        </button>
        <button
          type="button"
          className={cn(key, 'bg-brand-500 text-white hover:bg-brand-600')}
          onClick={onSubmit}
          disabled={!canSubmit}
          aria-label={t.auth.signIn}
        >
          <Check className="size-7" aria-hidden />
        </button>
      </div>
    </div>
  );
}
