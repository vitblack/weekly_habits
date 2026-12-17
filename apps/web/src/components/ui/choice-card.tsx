import type { LucideIcon } from 'lucide-react';
import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

interface ChoiceCardProps extends InputHTMLAttributes<HTMLInputElement> {
  icon: LucideIcon;
  title: string;
  description: string;
}

/** A large radio option: the whole card is the hit area. */
export function ChoiceCard({
  icon: Icon,
  title,
  description,
  className,
  ...props
}: ChoiceCardProps) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-line bg-paper p-4 transition-colors',
        'hover:border-brand-200 has-checked:border-brand-500 has-checked:bg-brand-50 has-focus-visible:ring-4 has-focus-visible:ring-brand-100',
        className,
      )}
    >
      <input type="radio" className="sr-only" {...props} />
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="flex flex-col">
        <span className="font-bold text-ink">{title}</span>
        <span className="text-sm text-ink-soft">{description}</span>
      </span>
    </label>
  );
}
