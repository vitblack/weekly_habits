import { z } from 'zod';
import { V } from './validation.js';
import { isValidTimeZone } from './dates.js';
import { hexColorSchema } from './habit.js';

/** ADULT: signs in with email. CHILD: a sub-account managed by a parent, signs in with a PIN. */
export const USER_KINDS = ['ADULT', 'CHILD'] as const;
export type UserKind = (typeof USER_KINDS)[number];

export const FAMILY_ROLES = ['OWNER', 'PARENT', 'CHILD'] as const;
export type FamilyRole = (typeof FAMILY_ROLES)[number];

/** The adults of a family: its owner and the parent they invited. */
export const MAX_PARENTS = 2;

/** FAMILY: a parent account that manages children. PERSONAL: habits for oneself only. */
export const ACCOUNT_TYPES = ['FAMILY', 'PERSONAL'] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const LOCALES = ['ro', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const timeZoneSchema = z.string().refine(isValidTimeZone, V.timeZone);
export const pinSchema = z.string().regex(/^\d{4,6}$/, V.pin);
const nameSchema = z.string().trim().min(1, V.nameRequired).max(40);
const passwordSchema = z.string().min(8, V.passwordLength).max(128);

export const registerSchema = z.object({
  name: nameSchema,
  email: z.email(V.email).toLowerCase(),
  password: passwordSchema,
  accountType: z.enum(ACCOUNT_TYPES),
  timezone: timeZoneSchema.default('Europe/Chisinau'),
  locale: z.enum(LOCALES).default('ro'),
});
export type RegisterInput = z.input<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.email(V.email).toLowerCase(),
  password: z.string().min(1, V.passwordRequired),
});
export type LoginInput = z.input<typeof loginSchema>;

/** A child signs in with the family code, picks their name, and types their PIN. */
export const childLoginSchema = z.object({
  familyCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6}$/, V.familyCode),
  childId: z.uuid(),
  pin: pinSchema,
});
export type ChildLoginInput = z.input<typeof childLoginSchema>;

export const createChildSchema = z.object({
  name: nameSchema,
  birthYear: z.number().int().min(1990).max(2100).optional(),
  avatar: z.string().trim().max(16).optional(),
  accentColor: hexColorSchema.optional(),
  pin: pinSchema,
});
export type CreateChildInput = z.input<typeof createChildSchema>;

export const updateChildSchema = createChildSchema.partial();
export type UpdateChildInput = z.input<typeof updateChildSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, V.currentPasswordRequired),
    newPassword: passwordSchema,
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ['newPassword'],
    message: V.passwordUnchanged,
  });
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email(V.email).toLowerCase(),
});
export type ForgotPasswordInput = z.input<typeof forgotPasswordSchema>;

/** The token comes from the link in the email. */
export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(200),
  newPassword: passwordSchema,
});
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;

/** The token comes from the link that a parent shares with the other one. */
export const familyInviteTokenSchema = z.object({ token: z.string().min(1).max(200) });
export type FamilyInviteTokenInput = z.input<typeof familyInviteTokenSchema>;

/** Deleting an account is confirmed with its password. */
export const deleteAccountSchema = z.object({
  password: z.string().min(1, V.confirmWithPassword),
});
export type DeleteAccountInput = z.input<typeof deleteAccountSchema>;

export const updateProfileSchema = z.object({
  name: nameSchema.optional(),
  timezone: timeZoneSchema.optional(),
  locale: z.enum(LOCALES).optional(),
  avatar: z.string().trim().max(16).optional(),
  accentColor: hexColorSchema.optional(),
});
export type UpdateProfileInput = z.input<typeof updateProfileSchema>;

/** Accent colours offered for profiles; the first two match the printed calendar. */
export const PROFILE_COLORS = [
  '#2b5fb0',
  '#c8631c',
  '#2f8f5b',
  '#8a4fbf',
  '#c23b5a',
  '#1f8a8a',
  '#b58a00',
  '#4a5568',
] as const;
