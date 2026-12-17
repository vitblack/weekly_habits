import { LOCALES } from '@weekly-habits/shared';
import { cn } from '@/lib/cn';
import { useLocale, useT } from './index';

const NAMES = { ro: 'Română', en: 'English' } as const;

/** RO | EN, for screens before sign-in. Signed-in users choose in Settings. */
export function LanguageSwitch() {
  const t = useT();
  const { locale, setLocale } = useLocale();
  return (
    <div
      role="group"
      aria-label={t.auth.language}
      className="flex rounded-xl bg-paper p-1 shadow-sm"
    >
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={locale === l}
          onClick={() => setLocale(l)}
          className={cn(
            'h-9 min-w-11 cursor-pointer rounded-lg px-2 text-sm font-bold uppercase transition-colors',
            locale === l ? 'bg-brand-50 text-brand-600' : 'text-ink-muted hover:text-ink',
          )}
        >
          {l}
          {/* The visible code stays part of the name: "RO — Română". */}
          <span className="sr-only"> — {NAMES[l]}</span>
        </button>
      ))}
    </div>
  );
}
