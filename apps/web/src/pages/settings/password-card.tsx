import { zodResolver } from '@hookform/resolvers/zod';
import {
  changePasswordSchema,
  type AuthResponse,
  type ChangePasswordInput,
} from '@weekly-habits/shared';
import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSession } from '@/auth/session';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { api, setAccessToken } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { CardTitle } from './card-title';
import { useT } from '@/i18n';

export function PasswordCard() {
  const { setMe } = useSession();
  const toast = useToast();
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState, reset } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      const session = await api<AuthResponse>('/auth/password', { method: 'POST', body: values });
      setAccessToken(session.accessToken);
      setMe(session.me);
      reset();
      toast({ message: t.settings.passwordChanged });
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <Card className="p-6">
      <form className="flex flex-col gap-5" onSubmit={(e) => void onSubmit(e)} noValidate>
        <CardTitle icon={<KeyRound className="size-5" aria-hidden />}>
          {t.settings.password}
        </CardTitle>
        <Field label={t.settings.currentPassword} error={formState.errors.currentPassword?.message}>
          <Input type="password" autoComplete="current-password" {...register('currentPassword')} />
        </Field>
        <Field
          label={t.settings.newPassword}
          hint={t.settings.newPasswordHint}
          error={formState.errors.newPassword?.message}
        >
          <Input type="password" autoComplete="new-password" {...register('newPassword')} />
        </Field>
        <FormError message={error} />
        <Button type="submit" className="self-start" loading={formState.isSubmitting}>
          {t.settings.changePassword}
        </Button>
      </form>
    </Card>
  );
}
