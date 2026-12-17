import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema } from '@weekly-habits/shared';
import { User, Users } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import type { z } from 'zod';
import { useSession } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ChoiceCard } from '@/components/ui/choice-card';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { AuthLayout } from '@/layouts/auth-layout';
import { errorMessage } from '@/lib/errors';

type FormInput = z.input<typeof registerSchema>;
type FormOutput = z.output<typeof registerSchema>;

export function RegisterPage() {
  const { register: signUp } = useSession();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      accountType: 'FAMILY',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      locale: 'ro',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await signUp(values);
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <AuthLayout
      title="Creează un cont"
      subtitle="Durează mai puțin de un minut."
      footer={
        <>
          Ai deja cont?{' '}
          <Link to="/login" className="font-bold text-brand-500 hover:underline">
            Intră
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <FormError message={error} />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-bold text-ink-soft">
            Pentru cine este contul?
          </legend>
          <ChoiceCard
            icon={Users}
            title="Familie"
            description="Creez deprinderi pentru copiii mei și urmăresc progresul lor."
            value="FAMILY"
            {...register('accountType')}
          />
          <ChoiceCard
            icon={User}
            title="Personal"
            description="Doar pentru deprinderile mele."
            value="PERSONAL"
            {...register('accountType')}
          />
        </fieldset>
        <Field label="Numele tău" error={formState.errors.name?.message}>
          <Input autoComplete="given-name" {...register('name')} />
        </Field>
        <Field label="Email" error={formState.errors.email?.message}>
          <Input type="email" autoComplete="email" inputMode="email" {...register('email')} />
        </Field>
        <Field
          label="Parolă"
          hint="Cel puțin 8 caractere."
          error={formState.errors.password?.message}
        >
          <Input type="password" autoComplete="new-password" {...register('password')} />
        </Field>
        <Button type="submit" size="lg" loading={formState.isSubmitting} className="mt-2">
          Creează contul
        </Button>
      </form>
    </AuthLayout>
  );
}
