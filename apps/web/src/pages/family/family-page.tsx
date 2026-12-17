import type { MeDto, UserDto } from '@weekly-habits/shared';
import { Check, Copy, Pencil, Plus, RefreshCw, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { useMe, useSession } from '@/auth/session';
import { Avatar } from '@/components/avatar';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { ChildForm } from './child-form';

type Editing = { mode: 'new' } | { mode: 'edit'; child: UserDto } | null;

export function FamilyPage() {
  const me = useMe();
  const { setMe } = useSession();
  const [editing, setEditing] = useState<Editing>(null);
  const [removing, setRemoving] = useState<UserDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const run = async (action: () => Promise<MeDto>) => {
    setBusy(true);
    setError(null);
    try {
      setMe(await action());
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (!me.family) {
    return (
      <section className="mx-auto max-w-lg">
        <h1 className="text-3xl font-extrabold">Contul meu</h1>
        <Card className="mt-6 flex flex-col items-start gap-4 p-6">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-500">
            <Users className="size-6" aria-hidden />
          </span>
          <div>
            <h2 className="text-xl font-extrabold">Ai copii?</h2>
            <p className="mt-1 text-ink-soft">
              Transformă contul în cont de familie ca să creezi profiluri pentru copii și să le
              urmărești deprinderile.
            </p>
          </div>
          <FormError message={error} />
          <Button
            loading={busy}
            onClick={() => void run(() => api<MeDto>('/family', { method: 'POST', body: {} }))}
          >
            Creează familia
          </Button>
        </Card>
      </section>
    );
  }

  const family = me.family;
  const children = family.members.filter((m) => m.role === 'CHILD');
  const copyCode = async () => {
    await navigator.clipboard.writeText(family.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-3xl font-extrabold">{family.name}</h1>
      <FormError message={error} />

      <Card className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h2 className="text-lg font-extrabold">Codul familiei</h2>
          <p className="text-sm text-ink-soft">
            Copiii îl scriu o singură dată pe dispozitivul lor, apoi își aleg numele și PIN-ul.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-brand-50 px-4 py-2 font-display text-3xl font-extrabold tracking-[0.25em] text-brand-600">
            {family.code}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void copyCode()}
            aria-label="Copiază codul"
            title="Copiază"
          >
            {copied ? (
              <Check className="size-5 text-success-500" aria-hidden />
            ) : (
              <Copy className="size-5" aria-hidden />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            disabled={busy}
            onClick={() => void run(() => api<MeDto>('/family/code', { method: 'POST' }))}
            aria-label="Generează un cod nou"
            title="Cod nou (cel vechi nu va mai funcționa)"
          >
            <RefreshCw className="size-5" aria-hidden />
          </Button>
        </div>
      </Card>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Copii</h2>
          <Button size="sm" onClick={() => setEditing({ mode: 'new' })}>
            <Plus className="size-4" aria-hidden /> Adaugă copil
          </Button>
        </div>
        {children.length === 0 ? (
          <Card className="p-8 text-center text-ink-soft">
            Încă nu ai adăugat niciun copil. Adaugă primul ca să-i poți crea deprinderi.
          </Card>
        ) : (
          <ul className="flex flex-col gap-3">
            {children.map((child) => (
              <li key={child.id}>
                <Card className="flex items-center gap-4 p-4">
                  <Avatar name={child.name} color={child.accentColor} />
                  <div className="flex-1">
                    <p className="font-bold">{child.name}</p>
                    {child.birthYear && (
                      <p className="text-sm text-ink-soft">
                        {new Date().getFullYear() - child.birthYear} ani
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setEditing({ mode: 'edit', child })}
                    aria-label={`Editează ${child.name}`}
                  >
                    <Pencil className="size-5" aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setRemoving(child)}
                    aria-label={`Șterge ${child.name}`}
                  >
                    <Trash2 className="size-5" aria-hidden />
                  </Button>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing?.mode === 'edit' ? `Editează — ${editing.child.name}` : 'Adaugă un copil'}
      >
        {editing && (
          <ChildForm
            child={editing.mode === 'edit' ? editing.child : undefined}
            usedColors={children.map((c) => c.accentColor)}
            onCancel={() => setEditing(null)}
            onSaved={(next) => {
              setMe(next);
              setEditing(null);
            }}
          />
        )}
      </Dialog>

      <Dialog open={removing !== null} onClose={() => setRemoving(null)} title="Ștergi profilul?">
        {removing && (
          <div className="flex flex-col gap-5">
            <p className="text-ink-soft">
              Profilul lui <strong className="text-ink">{removing.name}</strong> și tot istoricul
              bifărilor vor fi șterse definitiv.
            </p>
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setRemoving(null)}>
                Renunță
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                loading={busy}
                onClick={() =>
                  void run(() =>
                    api<MeDto>(`/family/children/${removing.id}`, { method: 'DELETE' }),
                  ).then((ok) => ok && setRemoving(null))
                }
              >
                Șterge
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </section>
  );
}
