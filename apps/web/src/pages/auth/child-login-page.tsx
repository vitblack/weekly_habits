import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { useSession } from '@/auth/session';
import { Avatar } from '@/components/avatar';
import { PinPad } from '@/components/pin-pad';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { AuthLayout } from '@/layouts/auth-layout';
import { api, ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/errors';

interface ChildProfile {
  id: string;
  name: string;
  avatar: string | null;
  accentColor: string;
}

const FAMILY_CODE_KEY = 'wh_family_code';

/** Family code → "who are you?" → PIN. The code is remembered on this device. */
export function ChildLoginPage() {
  const { childLogin } = useSession();
  const [code, setCode] = useState(() => localStorage.getItem(FAMILY_CODE_KEY) ?? '');
  const [family, setFamily] = useState<{ familyName: string; children: ChildProfile[] } | null>(
    null,
  );
  const [child, setChild] = useState<ChildProfile | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadFamily = async (familyCode: string) => {
    setBusy(true);
    setError(null);
    try {
      const result = await api<{ familyName: string; children: ChildProfile[] }>(
        '/auth/child/profiles',
        {
          method: 'POST',
          body: { familyCode },
          anonymous: true,
        },
      );
      localStorage.setItem(FAMILY_CODE_KEY, familyCode.toUpperCase());
      setFamily(result);
      if (result.children.length === 1) setChild(result.children[0]!);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submitPin = async () => {
    if (!child) return;
    setBusy(true);
    setError(null);
    try {
      await childLogin({ familyCode: code, childId: child.id, pin });
    } catch (e) {
      setError(errorMessage(e));
      setPin('');
      if (e instanceof ApiError && e.code === 'FAMILY_CODE_INVALID') setFamily(null);
    } finally {
      setBusy(false);
    }
  };

  const back = (
    <Link to="/login" className="font-bold text-brand-500 hover:underline">
      Sunt părinte
    </Link>
  );

  if (!family) {
    return (
      <AuthLayout
        title="Salut!"
        subtitle="Scrie codul familiei tale. Îl găsește părintele în aplicație."
        footer={back}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void loadFamily(code);
          }}
        >
          <FormError message={error} />
          <Field label="Codul familiei">
            <Input
              value={code}
              onChange={(e) =>
                setCode(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 6),
                )
              }
              className="h-14 text-center font-display text-3xl font-extrabold tracking-[0.4em] uppercase"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="······"
            />
          </Field>
          <Button type="submit" size="lg" loading={busy} disabled={code.length !== 6}>
            Mai departe
          </Button>
        </form>
      </AuthLayout>
    );
  }

  if (!child) {
    return (
      <AuthLayout title="Cine ești?" subtitle={family.familyName} footer={back}>
        {family.children.length === 0 ? (
          <p className="text-ink-soft">Părintele nu a adăugat încă niciun copil în familie.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3">
            {family.children.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => setChild(c)}
                  className="flex w-full cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-line p-5 transition-colors hover:border-brand-200 hover:bg-brand-50"
                >
                  <Avatar name={c.name} color={c.accentColor} size="lg" />
                  <span className="font-display text-xl font-bold">{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <Button variant="ghost" className="mt-4 w-full" onClick={() => setFamily(null)}>
          Alt cod de familie
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={`Bună, ${child.name}!`} subtitle="Scrie PIN-ul tău." footer={back}>
      <div className="flex flex-col gap-5">
        <FormError message={error} />
        <PinPad
          value={pin}
          onChange={setPin}
          onSubmit={() => void submitPin()}
          disabled={busy}
          error={!!error && !pin}
        />
        {family.children.length > 1 && (
          <Button variant="ghost" onClick={() => (setChild(null), setPin(''), setError(null))}>
            <ArrowLeft className="size-4" aria-hidden /> Nu sunt {child.name}
          </Button>
        )}
      </div>
    </AuthLayout>
  );
}
