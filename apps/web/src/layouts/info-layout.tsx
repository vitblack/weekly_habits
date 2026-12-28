import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useSession } from '@/auth/session';
import { Logo } from '@/components/logo';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n';
import { LanguageSwitch } from '@/i18n/language-switch';

/** A page to read, open to everyone: the privacy policy, the guide. */
export function InfoLayout({ children }: { children: ReactNode }) {
  const t = useT();
  const { state } = useSession();
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-6 px-4 py-6 sm:py-10">
      <div className="flex items-center justify-between gap-4">
        <Logo />
        {/* Signed-in users choose their language in Settings. */}
        {state.status === 'anonymous' && <LanguageSwitch />}
      </div>
      {/* Leads to sign-in when nobody is signed in. */}
      <Link
        to="/today"
        className="flex min-h-11 items-center gap-1 self-start font-bold text-ink-soft hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden /> {t.common.backToApp}
      </Link>
      <Card className="flex flex-col gap-8 p-6 sm:p-8">{children}</Card>
    </main>
  );
}

export function InfoSection({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 text-ink-soft">
      <h2 className="text-xl font-extrabold text-ink">{title}</h2>
      {children}
    </section>
  );
}

export function InfoList({ items }: { items: Record<string, string> }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-brand-500">
      {Object.entries(items).map(([key, text]) => (
        <li key={key}>{text}</li>
      ))}
    </ul>
  );
}
