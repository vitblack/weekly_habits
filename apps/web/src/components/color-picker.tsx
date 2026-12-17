import { PROFILE_COLORS } from '@weekly-habits/shared';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

const NAMES: Record<string, string> = {
  '#2b5fb0': 'Albastru',
  '#c8631c': 'Portocaliu',
  '#2f8f5b': 'Verde',
  '#8a4fbf': 'Mov',
  '#c23b5a': 'Roșu',
  '#1f8a8a': 'Turcoaz',
  '#b58a00': 'Galben',
  '#4a5568': 'Gri',
};

export function ColorPicker({
  value,
  onChange,
  label = 'Culoare',
}: {
  value: string | undefined;
  onChange(color: string): void;
  label?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold text-ink-soft">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {PROFILE_COLORS.map((color) => (
          <label
            key={color}
            className="relative flex size-11 cursor-pointer items-center justify-center rounded-full has-focus-visible:ring-4 has-focus-visible:ring-brand-100"
            style={{ backgroundColor: color }}
            title={NAMES[color]}
          >
            <input
              type="radio"
              className="sr-only"
              name={label}
              value={color}
              checked={value === color}
              onChange={() => onChange(color)}
              aria-label={NAMES[color]}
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
