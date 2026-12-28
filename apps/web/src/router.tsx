import { LoaderCircle } from 'lucide-react';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router';
import { useSession } from '@/auth/session';
import { AppLayout } from '@/layouts/app-layout';
import { ChildLoginPage } from '@/pages/auth/child-login-page';
import { ForgotPasswordPage } from '@/pages/auth/forgot-password-page';
import { LoginPage } from '@/pages/auth/login-page';
import { RegisterPage } from '@/pages/auth/register-page';
import { ResetPasswordPage } from '@/pages/auth/reset-password-page';
import { FamilyPage } from '@/pages/family/family-page';
import { JoinPage } from '@/pages/family/join-page';
import { SettingsPage } from '@/pages/settings/settings-page';
import { StatsPage } from '@/pages/stats/stats-page';
import { GuidePage } from '@/pages/guide/guide-page';
import { HabitEditorPage } from '@/pages/habits/habit-editor-page';
import { useT } from '@/i18n';
import { inviteToken, joinPath } from '@/lib/invite';
import { HabitsPage } from '@/pages/habits/habits-page';
import { PrintPage } from '@/pages/print/print-page';
import { PrivacyPage } from '@/pages/privacy/privacy-page';
import { TodayPage } from '@/pages/today/today-page';
import { WeekPage } from '@/pages/week/week-page';

function Splash() {
  const t = useT();
  return (
    <div
      className="flex min-h-dvh items-center justify-center"
      role="status"
      aria-label={t.common.loading}
    >
      <LoaderCircle className="size-8 animate-spin text-brand-500" aria-hidden />
    </div>
  );
}

/**
 * Only for signed-out visitors; signed-in users go to their day, or back to the invitation
 * that made them sign in.
 */
function GuestOnly() {
  const { state } = useSession();
  const invite = inviteToken(useLocation().hash);
  if (state.status === 'loading') return <Splash />;
  if (state.status === 'authenticated')
    return <Navigate to={invite ? joinPath(invite) : '/today'} replace />;
  return <Outlet />;
}

/** For signed-in and signed-out visitors alike. */
function AnySession() {
  const { state } = useSession();
  return state.status === 'loading' ? <Splash /> : <Outlet />;
}

function RequireSession({ bare = false }: { bare?: boolean }) {
  const { state } = useSession();
  if (state.status === 'loading') return <Splash />;
  if (state.status === 'anonymous') return <Navigate to="/login" replace />;
  return bare ? <Outlet /> : <AppLayout />;
}

export const router = createBrowserRouter([
  {
    element: <GuestOnly />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/child', element: <ChildLoginPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  {
    // These links may open on a device where someone is still signed in.
    element: <AnySession />,
    children: [
      { path: '/reset-password', element: <ResetPasswordPage /> },
      { path: '/join', element: <JoinPage /> },
    ],
  },
  {
    element: <RequireSession />,
    children: [
      { path: '/today', element: <TodayPage /> },
      { path: '/week', element: <WeekPage /> },
      { path: '/habits', element: <HabitsPage /> },
      { path: '/habits/new', element: <HabitEditorPage /> },
      { path: '/habits/:id/edit', element: <HabitEditorPage /> },
      { path: '/family', element: <FamilyPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '/stats', element: <StatsPage /> },
    ],
  },
  {
    // Full-screen, without the app's navigation: it is what gets printed.
    element: <RequireSession bare />,
    children: [{ path: '/print', element: <PrintPage /> }],
  },
  // Open to everyone, whatever the session: they do not even wait for it.
  { path: '/privacy', element: <PrivacyPage /> },
  { path: '/guide', element: <GuidePage /> },
  { path: '*', element: <Navigate to="/today" replace /> },
]);
