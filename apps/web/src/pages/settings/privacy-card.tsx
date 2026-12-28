import { todayInTimeZone } from '@weekly-habits/shared';
import { Download, ShieldCheck, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMe, useSession } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useT } from '@/i18n';
import { api, downloadFile } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { CardTitle } from './card-title';

/** GDPR: download a copy of the data, or delete the account. Adults only. */
export function PrivacyCard() {
  const me = useMe();
  const { logout } = useSession();
  const navigate = useNavigate();
  const t = useT();
  const st = t.settings;
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const membership = me.family?.members.find((m) => m.id === me.user.id);
  const otherParents =
    me.family?.members.filter((m) => m.id !== me.user.id && m.role !== 'CHILD') ?? [];
  const children = me.profiles.slice(1);
  const takesChildren = membership && membership.role !== 'CHILD' && !otherParents.length;

  const download = async () => {
    setError(null);
    setExporting(true);
    try {
      await downloadFile('/me/export', `deprinderi-${todayInTimeZone(me.user.timezone)}.json`);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  const remove = async (event: FormEvent) => {
    event.preventDefault();
    setDeleteError(null);
    setDeleting(true);
    try {
      await api<void>('/me', { method: 'DELETE', body: { password } });
      await logout();
      void navigate('/login', { replace: true });
    } catch (e) {
      setDeleteError(errorMessage(e));
      setDeleting(false);
    }
  };

  const close = () => {
    setConfirming(false);
    setPassword('');
    setDeleteError(null);
  };

  return (
    <Card className="flex flex-col gap-5 p-6">
      <CardTitle icon={<ShieldCheck className="size-5" aria-hidden />}>{st.myData}</CardTitle>
      <Link
        to="/privacy"
        className="flex min-h-11 items-center self-start font-bold text-brand-500 hover:underline"
      >
        {t.privacy.title}
      </Link>
      <div className="flex flex-col items-start gap-3">
        <p className="text-ink-soft">{st.exportBody(children.length > 0)}</p>
        <Button variant="secondary" loading={exporting} onClick={() => void download()}>
          <Download className="size-4" aria-hidden /> {st.exportButton}
        </Button>
        <FormError message={error} />
      </div>
      <hr className="border-line" />
      <div className="flex flex-col items-start gap-3">
        <p className="text-ink-soft">{st.deleteBody}</p>
        <Button
          variant="ghost"
          className="text-danger-500 hover:bg-danger-50"
          onClick={() => setConfirming(true)}
        >
          <Trash2 className="size-4" aria-hidden /> {st.deleteAccount}
        </Button>
      </div>

      <Dialog open={confirming} onClose={close} title={st.deleteTitle}>
        <form className="flex flex-col gap-5" onSubmit={(e) => void remove(e)}>
          <div className="flex flex-col gap-2 text-ink-soft">
            <p>{st.deleteWhat}</p>
            {takesChildren && children.length > 0 && (
              <p>{st.deleteChildren(children.map((c) => c.name).join(', '), children.length)}</p>
            )}
            <p>{st.downloadFirst}</p>
          </div>
          <Field label={st.confirmPassword}>
            <Input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </Field>
          <FormError message={deleteError} />
          <div className="flex gap-3">
            <Button type="button" variant="secondary" className="flex-1" onClick={close}>
              {t.common.cancel}
            </Button>
            <Button
              type="submit"
              variant="danger"
              className="flex-1"
              loading={deleting}
              disabled={!password}
            >
              {st.deleteForever}
            </Button>
          </div>
        </form>
      </Dialog>
    </Card>
  );
}
