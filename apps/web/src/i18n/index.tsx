import { LOCALES, validationKey } from '@weekly-habits/shared';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { MESSAGES, type Locale, type Messages } from './messages';

export type { Locale, Messages } from './messages';

const STORAGE_KEY = 'wh_locale';

/** Saved choice, then the browser's languages; Romanian when neither says otherwise. */
function initialLocale(): Locale {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && (LOCALES as readonly string[]).includes(saved)) return saved as Locale;
  for (const language of navigator.languages ?? [navigator.language]) {
    if (language.startsWith('ro')) return 'ro';
    if (language.startsWith('en')) return 'en';
  }
  return 'ro';
}

let current: Messages = MESSAGES.ro;
/** The active messages, for code outside React components (error formatting). */
export const currentMessages = () => current;

interface I18nValue {
  locale: Locale;
  t: Messages;
  setLocale(locale: Locale): void;
}

const I18nContext = createContext<I18nValue | null>(null);

function apply(locale: Locale) {
  current = MESSAGES[locale];
  document.documentElement.lang = locale;
  localStorage.setItem(STORAGE_KEY, locale);
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const locale = initialLocale();
    apply(locale);
    return locale;
  });
  const setLocale = useCallback((next: Locale) => {
    apply(next);
    setLocaleState(next);
  }, []);
  const value = useMemo(() => ({ locale, t: MESSAGES[locale], setLocale }), [locale, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside <I18nProvider>');
  return value;
}

export const useT = () => useI18n().t;
export const useLocale = () => {
  const { locale, setLocale } = useI18n();
  return { locale, setLocale };
};

/** Validation keys from the shared schemas, in the user's language; other text unchanged. */
export function translateMessage(message: string, t: Messages): string {
  const key = validationKey(message);
  return key ? t.validation[key] : message;
}
