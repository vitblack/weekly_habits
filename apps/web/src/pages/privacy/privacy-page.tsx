import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useSession } from '@/auth/session';
import { Logo } from '@/components/logo';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n';
import { LanguageSwitch } from '@/i18n/language-switch';
import { CONTACT_EMAIL, OPERATOR } from '@/lib/contact';

interface PolicySection {
  title: string;
  intro?: string;
  list?: Record<string, string>;
  note?: string;
}

/** The privacy policy, for anyone: it must open without an account. */
export function PrivacyPage() {
  const t = useT();
  const { state } = useSession();
  const p = t.privacy;
  const sections: PolicySection[] = Object.values(p.sections);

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
        <ArrowLeft className="size-4" aria-hidden /> {p.back}
      </Link>
      <Card className="flex flex-col gap-8 p-6 sm:p-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold">{p.title}</h1>
          <p className="text-sm text-ink-muted">{p.updated}</p>
          <p className="mt-2 text-ink-soft">{p.intro}</p>
        </header>
        {sections.map((s) => (
          <Section key={s.title} title={s.title}>
            {s.intro && <p>{s.intro}</p>}
            {s.list && (
              <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-brand-500">
                {Object.entries(s.list).map(([key, text]) => (
                  <li key={key}>{text}</li>
                ))}
              </ul>
            )}
            {s.note && <p>{s.note}</p>}
          </Section>
        ))}
        <Section title={p.contactTitle}>
          <p>
            {p.contact(OPERATOR)}{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-brand-500 underline">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </Section>
      </Card>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 text-ink-soft">
      <h2 className="text-xl font-extrabold text-ink">{title}</h2>
      {children}
    </section>
  );
}
