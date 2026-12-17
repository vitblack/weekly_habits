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
import { PasswordCard } from './password-card';
import { PrivacyCard } from './privacy-card';
import { ProfileCard } from './profile-card';

export function SettingsPage() {
  const me = useMe();
  return (
    <section className="mx-auto flex max-w-lg flex-col gap-6">
      <h1 className="text-3xl font-extrabold">Setări</h1>
      <ProfileCard />
      <DeviceCard />
      <PreferencesCard />
      {me.user.kind === 'ADULT' && <PasswordCard />}
      {me.user.kind === 'ADULT' && <PrivacyCard />}
    </section>
  );
}

function DeviceCard() {
  const push = usePushDevice();
  const toast = useToast();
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
        message: sent ? 'Am trimis o notificare de test.' : 'Nu am găsit niciun dispozitiv.',
      });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  let body: ReactNode;
  if (push.loading) {
    body = <p className="text-ink-soft">Se verifică…</p>;
  } else if (!push.available) {
    body = <p className="text-ink-soft">Notificările nu sunt încă disponibile pe acest server.</p>;
  } else if (push.support === 'needs-install') {
    body = (
      <div className="flex flex-col gap-3 text-ink-soft">
        <p>
          Pe iPhone și iPad, notificările merg doar din aplicația adăugată pe ecranul principal:
        </p>
        <ol className="flex flex-col gap-2">
          <li className="flex items-center gap-2">
            <Share className="size-5 shrink-0 text-brand-500" aria-hidden />
            Apasă <strong className="text-ink">Distribuie</strong> în Safari.
          </li>
          <li className="flex items-center gap-2">
            <SquarePlus className="size-5 shrink-0 text-brand-500" aria-hidden />
            Alege <strong className="text-ink">Adaugă pe ecranul principal</strong>.
          </li>
          <li className="flex items-center gap-2">
            <Bell className="size-5 shrink-0 text-brand-500" aria-hidden />
            Deschide Deprinderi de acolo și revino aici.
          </li>
        </ol>
      </div>
    );
  } else if (push.support === 'unsupported') {
    body = (
      <p className="text-ink-soft">
        Browserul acesta nu primește notificări. Încearcă Chrome, Edge, Firefox sau Safari.
      </p>
    );
  } else if (push.permission === 'denied') {
    body = (
      <p className="text-ink-soft">
        Notificările sunt blocate pentru acest site. Permite-le din setările browserului (iconița de
        lângă adresă), apoi reîncarcă pagina.
      </p>
    );
  } else if (push.subscribed) {
    body = (
      <div className="flex flex-col gap-4">
        <p className="flex items-center gap-2 font-bold text-success-600">
          <Bell className="size-5" aria-hidden /> Pornite pe acest dispozitiv
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void sendTest()}>
            <Send className="size-4" aria-hidden /> Trimite un test
          </Button>
          <Button variant="ghost" loading={push.busy} onClick={() => void attempt(push.disable)}>
            <BellOff className="size-4" aria-hidden /> Oprește
          </Button>
        </div>
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col items-start gap-4">
        <p className="text-ink-soft">
          Primești reamintirile direct pe acest dispozitiv, chiar dacă aplicația e închisă.
        </p>
        <Button loading={push.busy} onClick={() => void attempt(push.enable)}>
          <Bell className="size-4" aria-hidden /> Pornește notificările
        </Button>
      </div>
    );
  }

  return (
    <Card className="flex flex-col gap-4 p-6">
      <CardTitle icon={<Bell className="size-5" aria-hidden />}>
        Notificări pe acest dispozitiv
      </CardTitle>
      {body}
      <FormError message={error} />
    </Card>
  );
}

function PreferencesCard() {
  const me = useMe();
  const { setMe } = useSession();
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
      <CardTitle icon={<Moon className="size-5" aria-hidden />}>Ce primești</CardTitle>
      <Switch
        label="Reamintiri"
        description="La orele alese pentru fiecare deprindere, dacă nu e bifată încă."
        checked={settings.remindersEnabled}
        onChange={(remindersEnabled) => void save({ remindersEnabled })}
      />
      {!isChild && (
        <>
          <hr className="border-line" />
          <Switch
            label="Rezumatul serii"
            description={
              hasChildren
                ? 'Ce a mai rămas nebifat azi, la tine și la copii.'
                : 'Ce a mai rămas nebifat azi.'
            }
            checked={settings.summaryEnabled}
            onChange={(summaryEnabled) => void save({ summaryEnabled })}
          />
          {settings.summaryEnabled && (
            <label className="flex items-center justify-between gap-4">
              <span className="font-semibold text-ink-soft">Ora rezumatului</span>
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
            label="Ore de liniște"
            description="Fără notificări în acest interval, de exemplu noaptea."
            checked={settings.quietHours !== null}
            onChange={(on) =>
              void save({ quietHours: on ? { start: '22:00', end: '07:00' } : null })
            }
          />
          {settings.quietHours && (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2">
                <span className="font-semibold text-ink-soft">De la</span>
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
                <span className="font-semibold text-ink-soft">până la</span>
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
