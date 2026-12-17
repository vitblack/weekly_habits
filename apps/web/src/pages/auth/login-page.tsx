import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@weekly-habits/shared';
import { Baby } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { useSession } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { AuthLayout } from '@/layouts/auth-layout';
import { errorMessage } from '@/lib/errors';

export function LoginPage() {
  const { login } = useSession();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await login(values);
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <AuthLayout
      title="Bine ai revenit"
      subtitle="Intră în contul tău de părinte sau personal."
      footer={
        <>
          Nu ai cont?{' '}
          <Link to="/register" className="font-bold text-brand-500 hover:underline">
            Creează unul gratuit
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <FormError message={error} />
        <Field label="Email" error={formState.errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
        </Field>
        <Field label="Parolă" error={formState.errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...register('password')} />
        </Field>
        <Button type="submit" size="lg" loading={formState.isSubmitting} className="mt-2">
          Intră
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-sm text-ink-muted">
        <span className="h-px flex-1 bg-line" /> sau <span className="h-px flex-1 bg-line" />
      </div>
      <Link
        to="/child"
        className="flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-200 font-bold text-brand-600 transition-colors hover:bg-brand-50"
      >
        <Baby className="size-5" aria-hidden /> Sunt copil — intru cu codul familiei
      </Link>
    </AuthLayout>
  );
}
