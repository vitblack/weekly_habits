import { useQueryClient } from '@tanstack/react-query';
import type {
  AuthResponse,
  ChildLoginInput,
  LoginInput,
  MeDto,
  RegisterInput,
  ResetPasswordInput,
} from '@weekly-habits/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, refreshSession, setAccessToken, setSessionLostHandler } from '@/lib/api';
import { disablePush, syncPush } from '@/lib/push';
import { useLocale } from '@/i18n';

type SessionState =
  { status: 'loading' } | { status: 'anonymous' } | { status: 'authenticated'; me: MeDto };

interface SessionContextValue {
  state: SessionState;
  login(input: LoginInput): Promise<void>;
  register(input: RegisterInput): Promise<void>;
  childLogin(input: ChildLoginInput): Promise<void>;
  /** Sets a new password from an emailed link and signs in, whoever was signed in before. */
  resetPassword(input: ResetPasswordInput): Promise<void>;
  logout(): Promise<void>;
  /** Replaces the cached MeDto after a change (family, children, profile). */
  setMe(me: MeDto): void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: 'loading' });
  const queryClient = useQueryClient();
  const { setLocale } = useLocale();

  const start = useCallback(
    (session: AuthResponse) => {
      setAccessToken(session.accessToken);
      setState({ status: 'authenticated', me: session.me });
      setLocale(session.me.user.locale);
      void syncPush();
    },
    [setLocale],
  );

  const end = useCallback(() => {
    setAccessToken(null);
    queryClient.clear();
    setState({ status: 'anonymous' });
  }, [queryClient]);

  useEffect(() => {
    setSessionLostHandler(end);
    void refreshSession().then((session) =>
      session ? start(session) : setState({ status: 'anonymous' }),
    );
  }, [start, end]);

  const value = useMemo<SessionContextValue>(
    () => ({
      state,
      login: async (input) =>
        start(
          await api<AuthResponse>('/auth/login', { method: 'POST', body: input, anonymous: true }),
        ),
      register: async (input) =>
        start(
          await api<AuthResponse>('/auth/register', {
            method: 'POST',
            body: input,
            anonymous: true,
          }),
        ),
      childLogin: async (input) =>
        start(
          await api<AuthResponse>('/auth/child/login', {
            method: 'POST',
            body: input,
            anonymous: true,
          }),
        ),
      resetPassword: async (input) => {
        const session = await api<AuthResponse>('/auth/password/reset', {
          method: 'POST',
          body: input,
          anonymous: true,
        });
        queryClient.clear();
        start(session);
      },
      logout: async () => {
        // The next person to sign in on this device should not get these notifications.
        await disablePush();
        await api('/auth/logout', { method: 'POST', anonymous: true }).catch(() => undefined);
        end();
      },
      setMe: (me) => {
        setState({ status: 'authenticated', me });
        setLocale(me.user.locale);
      },
    }),
    [state, start, end, setLocale, queryClient],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>');
  return ctx;
}

/** The signed-in user's data; only for components under the authenticated layout. */
export function useMe(): MeDto {
  const { state } = useSession();
  if (state.status !== 'authenticated')
    throw new Error('useMe used outside an authenticated route');
  return state.me;
}
