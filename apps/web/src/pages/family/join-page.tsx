import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { FamilyInvitePreviewDto, MeDto } from '@weekly-habits/shared';
import { LoaderCircle } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useSession } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { useT } from '@/i18n';
import { AuthLayout } from '@/layouts/auth-layout';
import { api, ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { withInvite } from '@/lib/invite';

const primaryLink =
  'flex h-13 items-center justify-center rounded-2xl bg-brand-500 px-6 text-lg font-bold text-white transition-colors hover:bg-brand-600';
const secondaryLink =
  'flex h-13 items-center justify-center rounded-2xl border border-line-strong bg-paper px-6 text-lg font-bold transition-colors hover:bg-canvas';

/** Opened from the link that one parent sends the other, by anyone: signed in or not. */
export function JoinPage() {
  const { state, setMe, logout } = useSession();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const t = useT();
  const p = t.parents;
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState(false);

  const invite = useQuery({
    queryKey: ['invite', token],
    queryFn: () =>
      api<FamilyInvitePreviewDto>('/family/invite/preview', {
        method: 'POST',
        body: { token },
        anonymous: true,
      }),
    enabled: !!token,
    retry: false,
  });

  const accept = async () => {
    setError(null);
    setBusy(true);
    try {
      const me = await api<MeDto>('/family/join', { method: 'POST', body: { token } });
      setMe(me);
      void queryClient.invalidateQueries();
      toast({ message: p.joined(me.family!.name) });
      void navigate('/family', { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'INVITE_INVALID') setUsed(true);
      else setError(errorMessage(e));
      setBusy(false);
    }
  };

  if (!token || used || (invite.error instanceof ApiError && invite.error.status === 400)) {
    return (
      <AuthLayout title={p.invalidTitle} subtitle={p.invalid}>
        <Link to="/today" className={primaryLink}>
          {t.common.continue}
        </Link>
      </AuthLayout>
    );
  }
  if (invite.error) {
    return (
      <AuthLayout title={p.inviteTitle}>
        <div className="flex flex-col gap-4">
          <FormError message={errorMessage(invite.error)} />
          <Button size="lg" loading={invite.isFetching} onClick={() => void invite.refetch()}>
            {t.auth.tryAgain}
          </Button>
        </div>
      </AuthLayout>
    );
  }
  if (!invite.data) {
    return (
      <div
        className="flex min-h-dvh items-center justify-center"
        role="status"
        aria-label={t.common.loading}
      >
        <LoaderCircle className="size-8 animate-spin text-brand-500" aria-hidden />
      </div>
    );
  }

  const me = state.status === 'authenticated' ? state.me : null;
  const otherAccount = (
    <Button variant="ghost" onClick={() => void logout()}>
      {p.otherAccount}
    </Button>
  );

  let body: ReactNode;
  if (!me) {
    body = (
      <>
        <Link to={withInvite('/register', token)} className={primaryLink}>
          {p.newAccount}
        </Link>
        <Link to={withInvite('/login', token)} className={secondaryLink}>
          {p.haveAccount}
        </Link>
      </>
    );
  } else if (me.user.kind === 'CHILD') {
    body = (
      <>
        <p className="text-ink-soft">{p.childSignedIn}</p>
        {otherAccount}
      </>
    );
  } else if (me.family?.id === invite.data.familyId) {
    body = (
      <>
        <p className="text-ink-soft">{p.alreadyHere}</p>
        <Link to="/family" className={primaryLink}>
          {t.common.continue}
        </Link>
      </>
    );
  } else if (me.family && me.family.members.length > 1) {
    body = (
      <>
        <p className="text-ink-soft">{p.hasFamily}</p>
        {otherAccount}
      </>
    );
  } else {
    body = (
      <>
        <p className="break-words text-ink-soft">
          {p.signedInAs(`${me.user.name} (${me.user.email})`)}
        </p>
        {me.family && <p className="text-ink-soft">{p.replacesEmpty}</p>}
        <FormError message={error} />
        <Button size="lg" loading={busy} onClick={() => void accept()}>
          {p.accept}
        </Button>
        {otherAccount}
      </>
    );
  }

  return (
    <AuthLayout
      title={p.joinTitle(invite.data.invitedBy)}
      subtitle={p.joinBody(invite.data.familyName)}
    >
      <div className="flex flex-col gap-4">{body}</div>
    </AuthLayout>
  );
}
