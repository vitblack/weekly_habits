import { Link } from 'react-router';
import { useSession } from '@/auth/session';
import { useT } from '@/i18n';
import { InfoLayout, InfoList, InfoSection } from '@/layouts/info-layout';
import { CONTACT_EMAIL } from '@/lib/contact';

/** How a family gets started. Public, because its link is sent to people without an account. */
export function GuidePage() {
  const g = useT().guide;
  const { state } = useSession();
  const steps = Object.values(g.steps(window.location.host));

  return (
    <InfoLayout>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">{g.title}</h1>
        <p className="mt-2 text-ink-soft">{g.intro}</p>
      </header>
      <ol className="flex flex-col gap-8">
        {steps.map((step, i) => (
          <li key={step.title}>
            <InfoSection
              title={
                <span className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-base text-white">
                    <span className="sr-only">{g.step(i + 1)}: </span>
                    <span aria-hidden>{i + 1}</span>
                  </span>
                  {step.title}
                </span>
              }
            >
              <InfoList items={step.list} />
              {i === 0 && state.status === 'anonymous' && (
                <Link
                  to="/register"
                  className="inline-flex h-11 items-center self-start rounded-xl bg-brand-500 px-5 font-bold text-white hover:bg-brand-600"
                >
                  {g.createAccount}
                </Link>
              )}
            </InfoSection>
          </li>
        ))}
      </ol>
      <InfoSection title={g.helpTitle}>
        <InfoList items={g.help} />
      </InfoSection>
      <InfoSection title={g.feedbackTitle}>
        <p>
          {g.feedback}{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-brand-500 underline">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </InfoSection>
    </InfoLayout>
  );
}
