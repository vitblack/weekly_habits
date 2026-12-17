import { PROFILE_COLORS } from '@weekly-habits/shared';
import { Check } from 'lucide-react';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';

export function ColorPicker({
  value,
  onChange,
  label,
}: {
  value: string | undefined;
  onChange(color: string): void;
  label?: string;
}) {
  const t = useT();
  const legend = label ?? t.common.color;
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold text-ink-soft">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {PROFILE_COLORS.map((color) => (
          <label
            key={color}
            className="relative flex size-11 cursor-pointer items-center justify-center rounded-full has-focus-visible:ring-4 has-focus-visible:ring-brand-100"
            style={{ backgroundColor: color }}
            title={t.colors[color]}
          >
            <input
              type="radio"
              className="sr-only"
              name={legend}
              value={color}
              checked={value === color}
              onChange={() => onChange(color)}
              aria-label={t.colors[color]}
            />
            <Check
              className={cn('size-5 text-white', value !== color && 'invisible')}
              aria-hidden
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
