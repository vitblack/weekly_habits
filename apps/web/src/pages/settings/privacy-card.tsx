import { todayInTimeZone } from '@weekly-habits/shared';
import { Download, ShieldCheck, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useMe, useSession } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { CardTitle } from './card-title';

/** GDPR: download a copy of the data, or delete the account. Adults only. */
export function PrivacyCard() {
  const me = useMe();
  const { logout } = useSession();
  const navigate = useNavigate();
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
      const data = await api<unknown>('/me/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `deprinderi-${todayInTimeZone(me.user.timezone)}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      <CardTitle icon={<ShieldCheck className="size-5" aria-hidden />}>Datele mele</CardTitle>
      <div className="flex flex-col items-start gap-3">
        <p className="text-ink-soft">
          Descarcă o copie cu tot ce păstrăm despre cont
          {children.length ? ' și despre copii' : ''}: profiluri, deprinderi și bifări.
        </p>
        <Button variant="secondary" loading={exporting} onClick={() => void download()}>
          <Download className="size-4" aria-hidden /> Descarcă datele (JSON)
        </Button>
        <FormError message={error} />
      </div>
      <hr className="border-line" />
      <div className="flex flex-col items-start gap-3">
        <p className="text-ink-soft">Ștergerea contului este definitivă și nu poate fi anulată.</p>
        <Button
          variant="ghost"
          className="text-danger-500 hover:bg-danger-50"
          onClick={() => setConfirming(true)}
        >
          <Trash2 className="size-4" aria-hidden /> Șterge contul
        </Button>
      </div>

      <Dialog open={confirming} onClose={close} title="Ștergi contul?">
        <form className="flex flex-col gap-5" onSubmit={(e) => void remove(e)}>
          <div className="flex flex-col gap-2 text-ink-soft">
            <p>Se șterg definitiv contul tău, deprinderile și toate bifările.</p>
            {takesChildren && children.length > 0 && (
              <p>
                {children.length === 1 ? 'Se șterge și profilul lui ' : 'Se șterg și profilurile: '}
                <strong className="text-ink">{children.map((c) => c.name).join(', ')}</strong>, cu
                tot istoricul.
              </p>
            )}
            <p>Dacă vrei o copie, descarc-o înainte.</p>
          </div>
          <Field label="Parola, ca să confirmi">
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
              Renunță
            </Button>
            <Button
              type="submit"
              variant="danger"
              className="flex-1"
              loading={deleting}
              disabled={!password}
            >
              Șterge definitiv
            </Button>
          </div>
        </form>
      </Dialog>
    </Card>
  );
}
