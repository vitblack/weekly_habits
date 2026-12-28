import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, type LoginInput } from '@weekly-habits/shared';
import { Baby } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { useSession } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { AuthLayout } from '@/layouts/auth-layout';
import { errorMessage } from '@/lib/errors';
import { inviteToken, withInvite } from '@/lib/invite';
import { useT } from '@/i18n';

export function LoginPage() {
  const { login } = useSession();
  const t = useT();
  const invite = inviteToken(useLocation().hash);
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
      title={t.auth.loginTitle}
      subtitle={t.auth.loginSubtitle}
      footer={
        <>
          {t.auth.noAccount}{' '}
          <Link
            to={withInvite('/register', invite)}
            className="font-bold text-brand-500 hover:underline"
          >
            {t.auth.createFree}
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <FormError message={error} />
        <Field label={t.auth.email} error={formState.errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
        </Field>
        <Field label={t.auth.password} error={formState.errors.password?.message}>
          <Input type="password" autoComplete="current-password" {...register('password')} />
        </Field>
        <Button type="submit" size="lg" loading={formState.isSubmitting} className="mt-2">
          {t.auth.signIn}
        </Button>
        <Link
          to="/forgot-password"
          className="flex min-h-11 items-center self-center px-3 font-bold text-brand-500 hover:underline"
        >
          {t.auth.forgotPassword}
        </Link>
      </form>

      <div className="mt-2 mb-6 flex items-center gap-3 text-sm text-ink-muted">
        <span className="h-px flex-1 bg-line" /> {t.common.or}{' '}
        <span className="h-px flex-1 bg-line" />
      </div>
      <Link
        to="/child"
        className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-200 px-3 py-2 text-center font-bold text-brand-600 transition-colors hover:bg-brand-50"
      >
        <Baby className="size-5" aria-hidden /> {t.auth.childEntry}
      </Link>
    </AuthLayout>
  );
}
