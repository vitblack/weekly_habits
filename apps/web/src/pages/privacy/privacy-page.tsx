import { useT } from '@/i18n';
import { InfoLayout, InfoList, InfoSection } from '@/layouts/info-layout';
import { CONTACT_EMAIL, OPERATOR } from '@/lib/contact';

interface PolicySection {
  title: string;
  intro?: string;
  list?: Record<string, string>;
  note?: string;
}

/** The privacy policy, for anyone: it must open without an account. */
export function PrivacyPage() {
  const p = useT().privacy;
  const sections: PolicySection[] = Object.values(p.sections);

  return (
    <InfoLayout>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">{p.title}</h1>
        <p className="text-sm text-ink-muted">{p.updated}</p>
        <p className="mt-2 text-ink-soft">{p.intro}</p>
      </header>
      {sections.map((s) => (
        <InfoSection key={s.title} title={s.title}>
          {s.intro && <p>{s.intro}</p>}
          {s.list && <InfoList items={s.list} />}
          {s.note && <p>{s.note}</p>}
        </InfoSection>
      ))}
      <InfoSection title={p.contactTitle}>
        <p>
          {p.contact(OPERATOR)}{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-brand-500 underline">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </InfoSection>
    </InfoLayout>
  );
}
