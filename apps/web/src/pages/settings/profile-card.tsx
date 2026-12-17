import { zodResolver } from '@hookform/resolvers/zod';
import { V, type Locale, type MeDto } from '@weekly-habits/shared';
import { UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { useMe, useSession } from '@/auth/session';
import { ColorPicker } from '@/components/color-picker';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Segmented } from '@/components/ui/controls';
import { Field } from '@/components/ui/field';
import { Input, Select } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { useT } from '@/i18n';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { CardTitle } from './card-title';

const schema = z.object({
  name: z.string().trim().min(1, V.nameRequired).max(40),
  accentColor: z.string(),
  timezone: z.string().min(1),
});
type Values = z.infer<typeof schema>;

const LANGUAGES: { value: Locale; label: string }[] = [
  { value: 'ro', label: 'Română' },
  { value: 'en', label: 'English' },
];

const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function ProfileCard() {
  const me = useMe();
  const { setMe } = useSession();
  const toast = useToast();
  const t = useT();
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

  /** The language applies at once, for everyone, children included. */
  const changeLanguage = async (locale: Locale) => {
    setError(null);
    try {
      setMe(await api<MeDto>('/me', { method: 'PATCH', body: { locale } }));
    } catch (e) {
      setError(errorMessage(e));
    }
  };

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
      toast({ message: t.settings.profileSaved });
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <Card className="p-6">
      <form className="flex flex-col gap-5" onSubmit={(e) => void onSubmit(e)} noValidate>
        <CardTitle icon={<UserRound className="size-5" aria-hidden />}>
          {t.settings.profile}
        </CardTitle>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold text-ink-soft">{t.settings.language}</span>
          <Segmented<Locale>
            label={t.settings.language}
            value={me.user.locale}
            options={LANGUAGES}
            onChange={(locale) => void changeLanguage(locale)}
            columns={2}
          />
        </div>
        {isChild ? (
          <p className="text-ink-soft">{t.settings.childName(me.user.name)}</p>
        ) : (
          <Field label={t.settings.name} error={formState.errors.name?.message}>
            <Input autoComplete="name" {...register('name')} />
          </Field>
        )}
        <Controller
          control={control}
          name="accentColor"
          render={({ field }) => (
            <ColorPicker label={t.settings.myColor} value={field.value} onChange={field.onChange} />
          )}
        />
        {!isChild && (
          <Field label={t.settings.timezone} hint={t.settings.timezoneHint}>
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
            {t.settings.deviceTimezone(device.replace(/_/g, ' '))}{' '}
            <button
              type="button"
              className="cursor-pointer font-bold text-brand-600 underline underline-offset-2"
              onClick={() => setValue('timezone', device, { shouldDirty: true })}
            >
              {t.settings.useIt}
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
          {t.common.save}
        </Button>
      </form>
    </Card>
  );
}
