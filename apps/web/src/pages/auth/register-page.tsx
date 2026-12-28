import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema } from '@weekly-habits/shared';
import { User, Users } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import type { z } from 'zod';
import { useSession } from '@/auth/session';
import { PolicyNotice } from '@/components/policy-notice';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ChoiceCard } from '@/components/ui/choice-card';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { AuthLayout } from '@/layouts/auth-layout';
import { errorMessage } from '@/lib/errors';
import { inviteToken, withInvite } from '@/lib/invite';
import { useLocale, useT } from '@/i18n';

type FormInput = z.input<typeof registerSchema>;
type FormOutput = z.output<typeof registerSchema>;

export function RegisterPage() {
  const { register: signUp } = useSession();
  const t = useT();
  const { locale } = useLocale();
  // Someone invited joins that family next, so they need none of their own.
  const invite = inviteToken(useLocation().hash);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      accountType: invite ? 'PERSONAL' : 'FAMILY',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      locale,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await signUp({ ...values, locale });
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <AuthLayout
      title={t.auth.registerTitle}
      subtitle={invite ? t.parents.registerFirst : t.auth.registerSubtitle}
      footer={
        <>
          {t.auth.haveAccount}{' '}
          <Link
            to={withInvite('/login', invite)}
            className="font-bold text-brand-500 hover:underline"
          >
            {t.auth.signIn}
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <FormError message={error} />
        {!invite && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-bold text-ink-soft">{t.auth.accountFor}</legend>
            <ChoiceCard
              icon={Users}
              title={t.auth.familyTitle}
              description={t.auth.familyDescription}
              value="FAMILY"
              {...register('accountType')}
            />
            <ChoiceCard
              icon={User}
              title={t.auth.personalTitle}
              description={t.auth.personalDescription}
              value="PERSONAL"
              {...register('accountType')}
            />
          </fieldset>
        )}
        <Field label={t.auth.yourName} error={formState.errors.name?.message}>
          <Input autoComplete="given-name" {...register('name')} />
        </Field>
        <Field label={t.auth.email} error={formState.errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
        </Field>
        <Field
          label={t.auth.password}
          hint={t.auth.passwordHint}
          error={formState.errors.password?.message}
        >
          <Input type="password" autoComplete="new-password" {...register('password')} />
        </Field>
        <PolicyNotice text={t.privacy.registerNotice} />
        <Button type="submit" size="lg" loading={formState.isSubmitting}>
          {t.auth.createAccount}
        </Button>
      </form>
    </AuthLayout>
  );
}
