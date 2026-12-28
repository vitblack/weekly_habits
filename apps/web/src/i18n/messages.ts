import { auth } from './sections/auth';
import { colors } from './sections/colors';
import { common } from './sections/common';
import { dates } from './sections/dates';
import { errors } from './sections/errors';
import { family } from './sections/family';
import { guide } from './sections/guide';
import { habitForm } from './sections/habit-form';
import { habits } from './sections/habits';
import { nav } from './sections/nav';
import { parents } from './sections/parents';
import { print } from './sections/print';
import { privacy } from './sections/privacy';
import { push } from './sections/push';
import { settings } from './sections/settings';
import { stats } from './sections/stats';
import { tracking } from './sections/tracking';
import { validation } from './sections/validation';

const sections = {
  auth,
  colors,
  common,
  dates,
  errors,
  family,
  guide,
  habitForm,
  habits,
  nav,
  parents,
  print,
  privacy,
  push,
  settings,
  stats,
  tracking,
  validation,
};

type Sections = typeof sections;
export type Locale = 'ro' | 'en';
export type Messages = { [K in keyof Sections]: Sections[K]['ro'] };

function pick(locale: Locale): Messages {
  return Object.fromEntries(
    Object.entries(sections).map(([name, s]) => [name, s[locale]]),
  ) as Messages;
}

export const MESSAGES: Record<Locale, Messages> = { ro: pick('ro'), en: pick('en') };
