import { zodResolver } from '@hookform/resolvers/zod';
import { pinSchema, PROFILE_COLORS, V, type MeDto, type UserDto } from '@weekly-habits/shared';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { ColorPicker } from '@/components/color-picker';
import { PolicyNotice } from '@/components/policy-notice';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { useT } from '@/i18n';

const currentYear = new Date().getFullYear();

const formSchema = (isNew: boolean) =>
  z.object({
    name: z.string().trim().min(1, V.nameRequired).max(40),
    birthYear: z
      .string()
      .trim()
      .refine(
        (v) => v === '' || (/^\d{4}$/.test(v) && +v >= currentYear - 25 && +v <= currentYear),
        V.birthYear,
      ),
    accentColor: z.string(),
    pin: isNew ? pinSchema : z.union([z.literal(''), pinSchema]),
  });
type FormValues = z.infer<ReturnType<typeof formSchema>>;

interface ChildFormProps {
  child?: UserDto;
  usedColors: string[];
  onSaved(me: MeDto): void;
  onCancel(): void;
}

export function ChildForm({ child, usedColors, onSaved, onCancel }: ChildFormProps) {
  const isNew = !child;
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const { register, control, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(formSchema(isNew)),
    defaultValues: {
      name: child?.name ?? '',
      birthYear: child?.birthYear ? String(child.birthYear) : '',
      accentColor:
        child?.accentColor ??
        PROFILE_COLORS.find((c) => !usedColors.includes(c)) ??
        PROFILE_COLORS[0],
      pin: '',
    },
  });

  const onSubmit = handleSubmit(async ({ name, birthYear, accentColor, pin }) => {
    setError(null);
    const body = {
      name,
      accentColor,
      ...(birthYear ? { birthYear: Number(birthYear) } : {}),
      ...(pin ? { pin } : {}),
    };
    try {
      const me = isNew
        ? await api<MeDto>('/family/children', { method: 'POST', body })
        : await api<MeDto>(`/family/children/${child.id}`, { method: 'PATCH', body });
      onSaved(me);
    } catch (e) {
      setError(errorMessage(e));
    }
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <FormError message={error} />
      <Field label={t.family.firstName} error={formState.errors.name?.message}>
        <Input autoComplete="off" {...register('name')} />
      </Field>
      <Field label={t.family.birthYear} error={formState.errors.birthYear?.message}>
        <Input
          inputMode="numeric"
          placeholder={String(currentYear - 10)}
          {...register('birthYear')}
        />
      </Field>
      <Controller
        control={control}
        name="accentColor"
        render={({ field }) => <ColorPicker value={field.value} onChange={field.onChange} />}
      />
      <Field
        label={isNew ? t.family.pin : t.family.newPin}
        hint={isNew ? t.family.pinHint : t.family.keepPinHint}
        error={formState.errors.pin?.message}
      >
        <Input
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          className="tracking-[0.3em]"
          {...register('pin')}
        />
      </Field>
      {isNew && <PolicyNotice text={t.privacy.childNotice} />}
      <div className="mt-2 flex gap-3">
        <Button type="button" variant="secondary" className="flex-1" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button type="submit" className="flex-1" loading={formState.isSubmitting}>
          {isNew ? t.common.add : t.common.save}
        </Button>
      </div>
    </form>
  );
}
