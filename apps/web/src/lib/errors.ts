import { currentMessages, translateMessage } from '@/i18n';
import { ApiError } from './api';

/** An error whose message is already written for the user. */
export class UserFacingError extends Error {}

/** A sentence a person can act on, in their language, for any error thrown by `api()`. */
export function errorMessage(error: unknown): string {
  const t = currentMessages();
  if (error instanceof UserFacingError) return error.message;
  if (error instanceof ApiError) {
    if (error.code === 'VALIDATION')
      return error.details.map((d) => translateMessage(d.replace(/^[\w.]+: /, ''), t)).join(' ');
    return t.errors.codes[error.code] ?? (error.status >= 500 ? t.errors.server : error.code);
  }
  if (error instanceof TypeError) return t.errors.offline;
  return t.errors.unknown;
}
