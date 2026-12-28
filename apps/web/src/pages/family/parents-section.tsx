import {
  MAX_PARENTS,
  type FamilyDto,
  type FamilyInviteDto,
  type FamilyMemberDto,
  type MeDto,
} from '@weekly-habits/shared';
import { Check, Copy, LogOut, Send, UserMinus, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useMe, useSession } from '@/auth/session';
import { Avatar } from '@/components/avatar';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

/** The family's parents: who they are, inviting the second one, and leaving. */
export function ParentsSection({ family }: { family: FamilyDto }) {
  const me = useMe();
  const { setMe } = useSession();
  const t = useT();
  const p = t.parents;
  const [invite, setInvite] = useState<FamilyInviteDto | null>(null);
  const [removing, setRemoving] = useState<FamilyMemberDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const parents = family.members.filter((m) => m.role !== 'CHILD');
  const isOwner = parents.some((m) => m.id === me.user.id && m.role === 'OWNER');
  const leaving = removing?.id === me.user.id;
  const remaining = parents.find((m) => m.id !== removing?.id);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const createLink = () =>
    run(async () => setInvite(await api<FamilyInviteDto>('/family/invite', { method: 'POST' })));
  const remove = (parent: FamilyMemberDto) =>
    run(async () => {
      const next = await api<MeDto>(`/family/parents/${parent.id}`, { method: 'DELETE' });
      setRemoving(null);
      setMe(next);
    });

  return (
    <div>
      <h2 className="mb-3 text-xl font-extrabold">{p.title}</h2>
      <ul className="flex flex-col gap-3">
        {parents.map((parent) => {
          const isMe = parent.id === me.user.id;
          return (
            <li key={parent.id}>
              <Card className="flex items-center gap-4 p-4">
                <Avatar name={parent.name} color={parent.accentColor} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {parent.name}
                    {isMe && <span className="text-ink-muted"> ({t.common.you})</span>}
                  </p>
                  <p className="truncate text-sm text-ink-soft">{parent.email}</p>
                </div>
                {parents.length > 1 && (isMe || isOwner) && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    onClick={() => {
                      setError(null);
                      setRemoving(parent);
                    }}
                    aria-label={isMe ? p.leave : p.remove(parent.name)}
                    title={isMe ? p.leave : p.removeConfirm}
                  >
                    {isMe ? (
                      <LogOut className="size-5" aria-hidden />
                    ) : (
                      <UserMinus className="size-5" aria-hidden />
                    )}
                  </Button>
                )}
              </Card>
            </li>
          );
        })}
        {parents.length < MAX_PARENTS && (
          <li>
            <Card className="flex flex-col items-start gap-4 p-5">
              <div>
                <h3 className="font-extrabold">{p.inviteTitle}</h3>
                <p className="mt-1 text-sm text-ink-soft">{p.inviteBody}</p>
              </div>
              {!removing && <FormError message={error} />}
              <Button variant="secondary" loading={busy} onClick={() => void createLink()}>
                <UserPlus className="size-5" aria-hidden /> {p.createLink}
              </Button>
            </Card>
          </li>
        )}
      </ul>

      <Dialog open={invite !== null} onClose={() => setInvite(null)} title={p.linkTitle}>
        {invite && <InviteLink url={invite.url} />}
      </Dialog>

      <Dialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={leaving ? p.leaveTitle : p.removeTitle}
      >
        {removing && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2 text-ink-soft">
              <p>{leaving ? p.leaveBody(remaining?.name ?? '') : p.removeBody(removing.name)}</p>
              {!leaving && <p>{p.removeCode}</p>}
            </div>
            <FormError message={error} />
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setRemoving(null)}>
                {t.common.cancel}
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                loading={busy}
                onClick={() => void remove(removing)}
              >
                {leaving ? p.leaveConfirm : p.removeConfirm}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

function InviteLink({ url }: { url: string }) {
  const p = useT().parents;
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  // Rejects when the person closes the share sheet, which is no error.
  const share = () => navigator.share({ text: p.shareText, url }).catch(() => undefined);

  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink-soft">{p.linkBody}</p>
      <Field label={p.link} hint={p.linkReplaces}>
        <Input readOnly value={url} onFocus={(e) => e.target.select()} />
      </Field>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" className="flex-1" onClick={() => void copy()}>
          {copied ? (
            <Check className="size-5 text-success-500" aria-hidden />
          ) : (
            <Copy className="size-5" aria-hidden />
          )}
          <span aria-live="polite">{copied ? p.copied : p.copy}</span>
        </Button>
        {'share' in navigator && (
          <Button className="flex-1" onClick={() => void share()}>
            <Send className="size-5" aria-hidden /> {p.share}
          </Button>
        )}
      </div>
    </div>
  );
}
