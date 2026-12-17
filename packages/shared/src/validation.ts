/**
 * Validation messages are keys, not sentences: the API returns them in `field: key` form and
 * each client shows them in the user's language.
 */
export const V = {
  timeZone: 'v.timeZone',
  pin: 'v.pin',
  nameRequired: 'v.nameRequired',
  passwordLength: 'v.passwordLength',
  email: 'v.email',
  passwordRequired: 'v.passwordRequired',
  familyCode: 'v.familyCode',
  currentPasswordRequired: 'v.currentPasswordRequired',
  passwordUnchanged: 'v.passwordUnchanged',
  confirmWithPassword: 'v.confirmWithPassword',
  date: 'v.date',
  time: 'v.time',
  color: 'v.color',
  titleRequired: 'v.titleRequired',
  assigneeRequired: 'v.assigneeRequired',
  weekdayRequired: 'v.weekdayRequired',
  timesPerWeekRequired: 'v.timesPerWeekRequired',
  endBeforeStart: 'v.endBeforeStart',
  rangeOrder: 'v.rangeOrder',
  rangeTooLong: 'v.rangeTooLong',
  quietHoursEmpty: 'v.quietHoursEmpty',
  birthYear: 'v.birthYear',
} as const;

export type ValidationKey = keyof typeof V;

/** The key of a validation message, or null when it is not one of ours. */
export function validationKey(message: string): ValidationKey | null {
  if (!message.startsWith('v.')) return null;
  const key = message.slice(2) as ValidationKey;
  return key in V ? key : null;
}
