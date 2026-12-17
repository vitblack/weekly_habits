import { Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useT } from '@/i18n';

/** Pick one of a few options; a radio group under the hood. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  columns = 4,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange(value: T): void;
  /** On wider screens; phones always use two. */
  columns?: 2 | 4;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'grid grid-cols-2 gap-1 rounded-2xl bg-canvas p-1',
        columns === 4 && 'sm:grid-cols-4',
      )}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'h-11 cursor-pointer rounded-xl px-2 text-sm font-bold text-ink-soft transition-colors',
            value === o.value ? 'bg-paper text-brand-600 shadow-sm' : 'hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A pressed/unpressed button, for multi-select chips. */
export function Toggle({
  pressed,
  onPressedChange,
  children,
  className,
  label,
}: {
  pressed: boolean;
  onPressedChange(pressed: boolean): void;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      onClick={() => onPressedChange(!pressed)}
      className={cn(
        'inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 font-bold transition-colors',
        pressed
          ? 'border-brand-500 bg-brand-50 text-brand-600'
          : 'border-line bg-paper text-ink-soft hover:border-brand-200',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Stepper({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange(value: number): void;
  label: string;
}) {
  const t = useT();
  const btn =
    'flex size-11 cursor-pointer items-center justify-center rounded-xl border-2 border-line hover:bg-canvas disabled:opacity-40';
  return (
    <div className="flex items-center gap-3" role="group" aria-label={label}>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={t.common.less}
      >
        <Minus className="size-5" aria-hidden />
      </button>
      <span className="w-8 text-center font-display text-2xl font-extrabold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={t.common.more}
      >
        <Plus className="size-5" aria-hidden />
      </button>
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange(checked: boolean): void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="flex flex-col">
        <span className="font-bold">{label}</span>
        {description && <span className="text-sm text-ink-soft">{description}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        aria-hidden
        className="relative h-7 w-12 shrink-0 rounded-full bg-line-strong transition-colors peer-checked:bg-brand-500 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-100 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
      />
    </label>
  );
}
