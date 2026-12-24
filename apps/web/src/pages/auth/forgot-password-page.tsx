import { zodResolver } from '@hookform/resolvers/zod';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@weekly-habits/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { AuthLayout } from '@/layouts/auth-layout';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { useT } from '@/i18n';

export function ForgotPasswordPage() {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await api<void>('/auth/password/forgot', { method: 'POST', body: values, anonymous: true });
      setSentTo(values.email);
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  const back = (
    <Link to="/login" className="font-bold text-brand-500 hover:underline">
      {t.auth.backToSignIn}
    </Link>
  );

  if (sentTo) {
    return (
      <AuthLayout title={t.auth.linkSentTitle} footer={back}>
        <div role="status" className="flex flex-col gap-3 text-ink-soft">
          <p className="break-words">{t.auth.linkSent(sentTo)}</p>
          <p>{t.auth.linkSentHint}</p>
        </div>
        <Button variant="secondary" className="mt-6 w-full" onClick={() => setSentTo(null)}>
          {t.auth.tryAgain}
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title={t.auth.forgotTitle} subtitle={t.auth.forgotSubtitle} footer={back}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <FormError message={error} />
        <Field label={t.auth.email} error={formState.errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
        </Field>
        <Button type="submit" size="lg" loading={formState.isSubmitting} className="mt-2">
          {t.auth.sendLink}
        </Button>
      </form>
    </AuthLayout>
  );
}
