import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { UserFacingError } from '@/lib/errors';
import { currentSubscription, disablePush, enablePush, pushSupport } from '@/lib/push';

interface PushConfig {
  publicKey: string | null;
  devices: number;
}

const permissionNow = (): NotificationPermission =>
  'Notification' in window ? Notification.permission : 'denied';

/** Push notifications on this device, for the signed-in user. */
export function usePushDevice() {
  const qc = useQueryClient();
  const support = useMemo(pushSupport, []);
  const config = useQuery({
    queryKey: ['push-config'],
    queryFn: () => api<PushConfig>('/push/config'),
  });
  const [permission, setPermission] = useState(permissionNow);
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    void currentSubscription().then((s) => live && setSubscribed(Boolean(s)));
    return () => {
      live = false;
    };
  }, []);

  const run = useCallback(
    async (action: () => Promise<void>) => {
      setBusy(true);
      try {
        await action();
      } finally {
        setBusy(false);
        setPermission(permissionNow());
        setSubscribed(Boolean(await currentSubscription()));
        void qc.invalidateQueries({ queryKey: ['push-config'] });
      }
    },
    [qc],
  );

  const publicKey = config.data?.publicKey ?? null;
  return {
    support,
    loading: config.isPending || subscribed === null,
    /** The server has push keys configured. */
    available: Boolean(publicKey),
    permission,
    subscribed: Boolean(subscribed),
    busy,
    /** Throws PushSetupError when the browser refuses to subscribe. */
    enable: () =>
      run(async () => {
        if (!publicKey) return;
        try {
          await enablePush(publicKey);
        } catch (cause) {
          console.warn('Push subscription failed', cause);
          throw new PushSetupError();
        }
      }),
    disable: () => run(disablePush),
    sendTest: () => api<{ sent: number }>('/push/test', { method: 'POST' }),
  };
}

export class PushSetupError extends UserFacingError {
  constructor() {
    super('Nu am putut porni notificările pe acest dispozitiv. Încearcă din nou mai târziu.');
  }
}
