import { ApiError } from './api';

const MESSAGES: Record<string, string> = {
  EMAIL_TAKEN: 'Există deja un cont cu acest email.',
  INVALID_CREDENTIALS: 'Email sau parolă greșită.',
  PDF_UNAVAILABLE: 'PDF-ul nu poate fi generat acum. Folosește butonul Printează.',
  WRONG_PASSWORD: 'Parola actuală nu este corectă.',
  INVALID_PIN: 'PIN greșit. Mai încearcă o dată.',
  PIN_LOCKED:
    'Prea multe încercări greșite. Încearcă din nou peste 15 minute sau roagă un părinte să-ți schimbe PIN-ul.',
  FAMILY_CODE_INVALID: 'Nu am găsit nicio familie cu acest cod.',
  PARENT_ONLY: 'Doar un părinte poate face asta.',
  PROFILE_FORBIDDEN: 'Nu ai acces la acest profil.',
  CHILD_NOT_FOUND: 'Copilul nu a fost găsit.',
  ALREADY_IN_FAMILY: 'Faci deja parte dintr-o familie.',
  HTTP_429: 'Prea multe încercări. Așteaptă un minut și încearcă din nou.',
};

/** An error whose message is already written for the user. */
export class UserFacingError extends Error {}

/** A sentence a person can act on, for any error thrown by `api()`. */
export function errorMessage(error: unknown): string {
  if (error instanceof UserFacingError) return error.message;
  if (error instanceof ApiError) {
    if (error.code === 'VALIDATION')
      return error.details.map((d) => d.replace(/^[\w.]+: /, '')).join(' ');
    return (
      MESSAGES[error.code] ??
      (error.status >= 500 ? 'A apărut o problemă pe server. Încearcă din nou.' : error.code)
    );
  }
  if (error instanceof TypeError) return 'Nu există conexiune la server.';
  return 'Ceva n-a mers bine.';
}
