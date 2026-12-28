import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from '@/components/logo';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n';
import { LanguageSwitch } from '@/i18n/language-switch';

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const t = useT();
  return (
    <main className="flex min-h-dvh flex-col items-center px-4 py-6 sm:justify-center sm:py-10">
      <div className="mb-4 flex w-full max-w-md justify-end">
        <LanguageSwitch />
      </div>
      <Logo className="mb-8" />
      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {subtitle && <p className="mt-1 text-ink-soft">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </Card>
      {footer && <div className="mt-6 text-center text-ink-soft">{footer}</div>}
      <nav className="mt-2 flex text-sm text-ink-muted">
        <Link to="/guide" className="flex min-h-11 items-center px-3 hover:underline">
          {t.guide.link}
        </Link>
        <Link to="/privacy" className="flex min-h-11 items-center px-3 hover:underline">
          {t.privacy.link}
        </Link>
      </nav>
    </main>
  );
}
