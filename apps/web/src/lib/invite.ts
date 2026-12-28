/**
 * An invitation to a family travels in the fragment, like the link that carries it: as `token`
 * on the invitation's own page, as `invite` on the sign-in and sign-up pages, which lead back.
 */
export const inviteToken = (hash: string) => new URLSearchParams(hash.slice(1)).get('invite');

export const joinPath = (token: string) => `/join#${new URLSearchParams({ token }).toString()}`;

export const withInvite = (path: string, token: string | null) =>
  token ? `${path}#${new URLSearchParams({ invite: token }).toString()}` : path;
