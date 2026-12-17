import { zodResolver } from '@hookform/resolvers/zod';
import type { MeDto } from '@weekly-habits/shared';
import { UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useMe, useSession } from '@/auth/session';
import { ColorPicker } from '@/components/color-picker';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Select } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { CardTitle } from './card-title';

const schema = z.object({
  name: z.string().trim().min(1, 'Numele este obligatoriu').max(40),
  accentColor: z.string(),
  timezone: z.string().min(1),
});
type Values = z.infer<typeof schema>;

const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function ProfileCard() {
  const me = useMe();
  const { setMe } = useSession();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const isChild = me.user.kind === 'CHILD';
  const zones = useMemo(() => {
    const all = Intl.supportedValuesOf('timeZone');
    return all.includes(me.user.timezone) ? all : [me.user.timezone, ...all];
  }, [me.user.timezone]);

  const { register, control, handleSubmit, formState, setValue, watch, reset } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: me.user.name,
      accentColor: me.user.accentColor,
      timezone: me.user.timezone,
    },
  });
  const timezone = watch('timezone');
  const device = deviceTimeZone();

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      const body = isChild ? { accentColor: values.accentColor } : values;
      const updated = await api<MeDto>('/me', { method: 'PATCH', body });
      setMe(updated);
      reset({
        name: updated.user.name,
        accentColor: updated.user.accentColor,
        timezone: updated.user.timezone,
      });
      toast({ message: 'Am salvat profilul.' });
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <Card className="p-6">
      <form className="flex flex-col gap-5" onSubmit={(e) => void onSubmit(e)} noValidate>
        <CardTitle icon={<UserRound className="size-5" aria-hidden />}>Profilul meu</CardTitle>
        {isChild ? (
          <p className="text-ink-soft">
            Numele tău este <strong className="text-ink">{me.user.name}</strong>. Doar un părinte îl
            poate schimba.
          </p>
        ) : (
          <Field label="Nume" error={formState.errors.name?.message}>
            <Input autoComplete="name" {...register('name')} />
          </Field>
        )}
        <Controller
          control={control}
          name="accentColor"
          render={({ field }) => (
            <ColorPicker label="Culoarea mea" value={field.value} onChange={field.onChange} />
          )}
        />
        {!isChild && (
          <Field
            label="Fus orar"
            hint="Ziua de azi, reamintirile și rezumatul serii se calculează după el."
          >
            <Select {...register('timezone')}>
              {zones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone.replace(/_/g, ' ')}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {!isChild && timezone !== device && (
          <p className="-mt-3 text-sm text-ink-soft">
            Dispozitivul acesta e pe {device.replace(/_/g, ' ')}.{' '}
            <button
              type="button"
              className="cursor-pointer font-bold text-brand-600 underline underline-offset-2"
              onClick={() => setValue('timezone', device, { shouldDirty: true })}
            >
              Folosește-l
            </button>
          </p>
        )}
        <FormError message={error} />
        <Button
          type="submit"
          className="self-start"
          loading={formState.isSubmitting}
          disabled={!formState.isDirty}
        >
          Salvează
        </Button>
      </form>
    </Card>
  );
}
