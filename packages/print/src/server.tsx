import { readFileSync } from 'node:fs';
import {
  indexLogs,
  type HabitDto,
  type HabitLogDto,
  type LocalDate,
  type UserDto,
} from '@weekly-habits/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { WeeklySheet, type SheetLocale } from './weekly-sheet.js';

let css: string | undefined;
const sheetCss = () => (css ??= readFileSync(new URL('./sheet.css', import.meta.url), 'utf8'));

const FONTS =
  'https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700;800&family=Nunito:ital,wght@0,400;0,600;0,700;0,800;1,600&display=swap';

export interface SheetsInput {
  profiles: UserDto[];
  habits: HabitDto[];
  logs: HabitLogDto[];
  monday: LocalDate;
  filled: boolean;
  locale?: SheetLocale;
}

/** A complete HTML document with one A4 landscape page per profile, ready to print to PDF. */
export function renderSheetsDocument({
  profiles,
  habits,
  logs,
  monday,
  filled,
  locale = 'ro',
}: SheetsInput): string {
  const index = indexLogs(logs);
  const body = renderToStaticMarkup(
    <div className="sheet-root">
      <div className="sheets">
        {profiles.map((profile) => (
          <WeeklySheet
            key={profile.id}
            profile={profile}
            habits={habits}
            logs={index}
            monday={monday}
            filled={filled}
            locale={locale}
          />
        ))}
      </div>
    </div>,
  );
  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<title>${locale === 'en' ? 'Weekly planner' : 'Calendar săptămânal'}</title>
<link rel="stylesheet" href="${FONTS}">
<style>body{margin:0}${sheetCss()}</style>
</head>
<body>${body}</body>
</html>`;
}
