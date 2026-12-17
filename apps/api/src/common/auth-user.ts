import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { UserKind } from '@weekly-habits/shared';

/** What the access token says about the caller. */
export interface AuthUser {
  id: string;
  kind: UserKind;
}

export const IS_PUBLIC = 'isPublic';
/** Marks a route that needs no access token. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
/** Requires a token on one route of a controller marked @Public(). */
export const Authenticated = () => SetMetadata(IS_PUBLIC, false);

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest<{ user: AuthUser }>().user;
});
