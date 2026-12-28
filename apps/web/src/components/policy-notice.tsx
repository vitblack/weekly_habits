import { Link } from 'react-router';
import { useT } from '@/i18n';

/** "By doing this, you agree to the privacy policy", above a form's submit button. */
export function PolicyNotice({ text }: { text: string }) {
  const t = useT();
  return (
    <p className="text-sm text-ink-muted">
      {text} {/* In a new tab, so that what was typed in the form is not lost. */}
      <Link to="/privacy" target="_blank" className="font-bold text-brand-500 underline">
        {t.privacy.policy}
      </Link>
      .
    </p>
  );
}
