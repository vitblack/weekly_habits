import { BellRing, X } from 'lucide-react';
import { useState } from 'react';
import { useMe } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { errorMessage } from '@/lib/errors';
import { usePushDevice } from './use-push-device';

const DISMISSED = 'wh_push_prompt_dismissed';

/** Offers to turn on notifications on this device, once, until dismissed. */
export function PushPrompt() {
  const me = useMe();
  const push = usePushDevice();
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISSED) === '1');
  const [error, setError] = useState<string | null>(null);

  if (
    dismissed ||
    push.loading ||
    !push.available ||
    push.support !== 'supported' ||
    (push.permission !== 'default' && !error) ||
    push.subscribed
  )
    return null;

  const dismiss = () => {
    localStorage.setItem(DISMISSED, '1');
    setDismissed(true);
  };
  const isChild = me.user.kind === 'CHILD';

  return (
    <Card className="flex items-start gap-4 border-brand-100 bg-brand-50/60 p-4 sm:items-center">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-paper text-brand-500">
        <BellRing className="size-6" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <h2 className="font-extrabold">Primește reamintiri pe acest dispozitiv</h2>
          <p className="text-sm text-ink-soft">
            {isChild
              ? 'O notificare la ora fiecărei deprinderi, cu buton „Făcut”.'
              : 'La ora fiecărei deprinderi și seara, un rezumat cu ce a mai rămas.'}
          </p>
          {error && (
            <div className="mt-2">
              <FormError message={error} />
            </div>
          )}
        </div>
        <Button
          className="self-start sm:self-auto"
          loading={push.busy}
          onClick={() => void push.enable().catch((e: unknown) => setError(errorMessage(e)))}
        >
          Pornește
        </Button>
      </div>
      <Button variant="ghost" size="icon" aria-label="Nu acum" title="Nu acum" onClick={dismiss}>
        <X className="size-5" aria-hidden />
      </Button>
    </Card>
  );
}
