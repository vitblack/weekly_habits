import { zodResolver } from '@hookform/resolvers/zod';
import { resetPasswordSchema } from '@weekly-habits/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import type { z } from 'zod';
import { useSession } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { AuthLayout } from '@/layouts/auth-layout';
import { ApiError } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { useT } from '@/i18n';

const formSchema = resetPasswordSchema.pick({ newPassword: true });

/** Opened from the emailed link, which carries the token in its fragment. */
export function ResetPasswordPage() {
  const { state, resetPassword } = useSession();
  const navigate = useNavigate();
  const t = useT();
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token');
  const [invalid, setInvalid] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<z.input<typeof formSchema>>({
    resolver: zodResolver(formSchema),
  });

  const onSubmit = handleSubmit(async ({ newPassword }) => {
    setError(null);
    try {
      await resetPassword({ token: token!, newPassword });
      void navigate('/today', { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'RESET_LINK_INVALID') setInvalid(true);
      else setError(errorMessage(e));
    }
  });

  if (!token || invalid) {
    // Signed-in visitors would be sent away from the page that asks for a new link.
    const signedIn = state.status === 'authenticated';
    return (
      <AuthLayout title={t.auth.linkInvalidTitle} subtitle={t.auth.linkInvalid}>
        <Link
          to={signedIn ? '/today' : '/forgot-password'}
          className="flex h-13 items-center justify-center rounded-2xl bg-brand-500 px-6 text-lg font-bold text-white transition-colors hover:bg-brand-600"
        >
          {signedIn ? t.common.continue : t.auth.requestNewLink}
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <FormError message={error} />
        <Field
          label={t.auth.newPassword}
          hint={t.auth.passwordHint}
          error={formState.errors.newPassword?.message}
        >
          <Input type="password" autoComplete="new-password" {...register('newPassword')} />
        </Field>
        <Button type="submit" size="lg" loading={formState.isSubmitting} className="mt-2">
          {t.auth.savePassword}
        </Button>
      </form>
    </AuthLayout>
  );
}
