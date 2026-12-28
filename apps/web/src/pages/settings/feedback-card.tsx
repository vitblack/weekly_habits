import { Mail, MessageCircleHeart } from 'lucide-react';
import { Link } from 'react-router';
import { Card } from '@/components/ui/card';
import { useT } from '@/i18n';
import { CONTACT_EMAIL } from '@/lib/contact';
import { CardTitle } from './card-title';

/** Opens an email to whoever runs the app. Adults only: we ask no child to write to us. */
export function FeedbackCard() {
  const t = useT();
  const st = t.settings;
  return (
    <Card className="flex flex-col gap-4 p-6">
      <CardTitle icon={<MessageCircleHeart className="size-5" aria-hidden />}>
        {st.feedback}
      </CardTitle>
      <p className="text-ink-soft">{st.feedbackBody}</p>
      <a
        href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(st.feedbackSubject)}`}
        className="inline-flex h-11 items-center gap-2 self-start rounded-xl border border-line-strong bg-paper px-5 font-bold transition-colors hover:bg-canvas"
      >
        <Mail className="size-4" aria-hidden /> {st.feedbackButton}
      </a>
      {/* Without a mail app the link does nothing, so the address is there to copy. */}
      <p className="text-sm text-ink-muted">
        {st.feedbackFallback} <span className="font-bold select-all">{CONTACT_EMAIL}</span>
      </p>
      <Link
        to="/guide"
        className="flex min-h-11 items-center self-start font-bold text-brand-500 hover:underline"
      >
        {t.guide.title}
      </Link>
    </Card>
  );
}
