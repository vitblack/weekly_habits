import type { MeDto, UpdateNotificationSettings } from '@weekly-habits/shared';
import { Bell, BellOff, Moon, Send, Share, SquarePlus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useMe, useSession } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/controls';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { usePushDevice } from '@/notifications/use-push-device';
import { CardTitle } from './card-title';
import { FeedbackCard } from './feedback-card';
import { PasswordCard } from './password-card';
import { PrivacyCard } from './privacy-card';
import { ProfileCard } from './profile-card';
import { useT } from '@/i18n';

export function SettingsPage() {
  const me = useMe();
  const t = useT();
  return (
    <section className="mx-auto flex max-w-lg flex-col gap-6">
      <h1 className="text-3xl font-extrabold">{t.settings.title}</h1>
      <ProfileCard />
      <DeviceCard />
      <PreferencesCard />
      {me.user.kind === 'ADULT' && <FeedbackCard />}
      {me.user.kind === 'ADULT' && <PasswordCard />}
      {me.user.kind === 'ADULT' && <PrivacyCard />}
    </section>
  );
}

function DeviceCard() {
  const push = usePushDevice();
  const toast = useToast();
  const p = useT().push;
  const [error, setError] = useState<string | null>(null);

  const attempt = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const sendTest = async () => {
    setError(null);
    try {
      const { sent } = await push.sendTest();
      toast({
        message: sent ? p.testSent : p.noDevice,
      });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  let body: ReactNode;
  if (push.loading) {
    body = <p className="text-ink-soft">{p.checking}</p>;
  } else if (!push.available) {
    body = <p className="text-ink-soft">{p.unavailable}</p>;
  } else if (push.support === 'needs-install') {
    body = (
      <div className="flex flex-col gap-3 text-ink-soft">
        <p>{p.iosIntro}</p>
        <ol className="flex flex-col gap-2">
          <li className="flex items-center gap-2">
            <Share className="size-5 shrink-0 text-brand-500" aria-hidden />
            {p.iosShare}
          </li>
          <li className="flex items-center gap-2">
            <SquarePlus className="size-5 shrink-0 text-brand-500" aria-hidden />
            {p.iosAdd}
          </li>
          <li className="flex items-center gap-2">
            <Bell className="size-5 shrink-0 text-brand-500" aria-hidden />
            {p.iosOpen}
          </li>
        </ol>
      </div>
    );
  } else if (push.support === 'unsupported') {
    body = <p className="text-ink-soft">{p.unsupported}</p>;
  } else if (push.permission === 'denied') {
    body = <p className="text-ink-soft">{p.blocked}</p>;
  } else if (push.subscribed) {
    body = (
      <div className="flex flex-col gap-4">
        <p className="flex items-center gap-2 font-bold text-success-600">
          <Bell className="size-5" aria-hidden /> {p.on}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void sendTest()}>
            <Send className="size-4" aria-hidden /> {p.sendTest}
          </Button>
          <Button variant="ghost" loading={push.busy} onClick={() => void attempt(push.disable)}>
            <BellOff className="size-4" aria-hidden /> {p.turnOff}
          </Button>
        </div>
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col items-start gap-4">
        <p className="text-ink-soft">{p.offBody}</p>
        <Button loading={push.busy} onClick={() => void attempt(push.enable)}>
          <Bell className="size-4" aria-hidden /> {p.turnOnLong}
        </Button>
      </div>
    );
  }

  return (
    <Card className="flex flex-col gap-4 p-6">
      <CardTitle icon={<Bell className="size-5" aria-hidden />}>{p.deviceTitle}</CardTitle>
      {body}
      <FormError message={error} />
    </Card>
  );
}

function PreferencesCard() {
  const me = useMe();
  const { setMe } = useSession();
  const p = useT().push;
  const [error, setError] = useState<string | null>(null);
  const settings = me.notifications;
  const isChild = me.user.kind === 'CHILD';
  const hasChildren = me.profiles.length > 1;

  const save = async (change: UpdateNotificationSettings) => {
    setError(null);
    try {
      setMe(await api<MeDto>('/me/notifications', { method: 'PATCH', body: change }));
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const validTime = (value: string) => /^\d{2}:\d{2}$/.test(value);

  return (
    <Card className="flex flex-col gap-5 p-6">
      <CardTitle icon={<Moon className="size-5" aria-hidden />}>{p.whatYouGet}</CardTitle>
      <Switch
        label={p.reminders}
        description={p.remindersHint}
        checked={settings.remindersEnabled}
        onChange={(remindersEnabled) => void save({ remindersEnabled })}
      />
      {!isChild && (
        <>
          <hr className="border-line" />
          <Switch
            label={p.summary}
            description={hasChildren ? p.summaryHintFamily : p.summaryHint}
            checked={settings.summaryEnabled}
            onChange={(summaryEnabled) => void save({ summaryEnabled })}
          />
          {settings.summaryEnabled && (
            <label className="flex items-center justify-between gap-4">
              <span className="font-semibold text-ink-soft">{p.summaryTime}</span>
              <Input
                type="time"
                className="w-32"
                defaultValue={settings.summaryTime}
                onChange={(e) =>
                  validTime(e.target.value) && void save({ summaryTime: e.target.value })
                }
              />
            </label>
          )}
          <hr className="border-line" />
          <Switch
            label={p.quiet}
            description={p.quietHint}
            checked={settings.quietHours !== null}
            onChange={(on) =>
              void save({ quietHours: on ? { start: '22:00', end: '07:00' } : null })
            }
          />
          {settings.quietHours && (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2">
                <span className="font-semibold text-ink-soft">{p.from}</span>
                <Input
                  type="time"
                  className="w-32"
                  defaultValue={settings.quietHours.start}
                  onChange={(e) =>
                    validTime(e.target.value) &&
                    void save({ quietHours: { ...settings.quietHours!, start: e.target.value } })
                  }
                />
              </label>
              <label className="flex items-center gap-2">
                <span className="font-semibold text-ink-soft">{p.to}</span>
                <Input
                  type="time"
                  className="w-32"
                  defaultValue={settings.quietHours.end}
                  onChange={(e) =>
                    validTime(e.target.value) &&
                    void save({ quietHours: { ...settings.quietHours!, end: e.target.value } })
                  }
                />
              </label>
            </div>
          )}
        </>
      )}
      <FormError message={error} />
    </Card>
  );
}
