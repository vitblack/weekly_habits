import {
  CalendarCheck,
  ChartColumnBig,
  CalendarDays,
  ListChecks,
  LogOut,
  Settings,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { useMe, useSession } from '@/auth/session';
import { Avatar } from '@/components/avatar';
import { Logo } from '@/components/logo';
import { Button } from '@/components/ui/button';
import { useT } from '@/i18n';
import { cn } from '@/lib/cn';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export function AppLayout() {
  const me = useMe();
  const { logout } = useSession();
  const isChild = me.user.kind === 'CHILD';
  const t = useT();

  const nav: NavItem[] = [
    { to: '/today', label: t.nav.today, icon: CalendarCheck },
    { to: '/week', label: t.nav.week, icon: CalendarDays },
    ...(isChild ? [] : [{ to: '/habits', label: t.nav.habits, icon: ListChecks }]),
    ...(isChild
      ? []
      : [{ to: '/family', label: me.family ? t.nav.family : t.nav.account, icon: Users }]),
  ];
  // Children: Azi, Săptămâna, Progres. Adults also get Deprinderi and Familia: five at most.
  nav.splice(2, 0, { to: '/stats', label: t.nav.progress, icon: ChartColumnBig });

  return (
    <div className="min-h-dvh pb-24 md:pb-0">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-4">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label={t.nav.main}>
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex h-10 items-center gap-2 rounded-xl px-3.5 font-bold text-ink-soft transition-colors hover:bg-canvas',
                    isActive && 'bg-brand-50 text-brand-600',
                  )
                }
              >
                <item.icon className="size-5" aria-hidden />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <NavLink
              to="/settings"
              aria-label={t.nav.settings}
              title={t.nav.settings}
              className={({ isActive }) =>
                cn(
                  'flex size-10 items-center justify-center rounded-xl text-ink-soft transition-colors hover:bg-black/5',
                  isActive && 'bg-brand-50 text-brand-600',
                )
              }
            >
              <Settings className="size-5" aria-hidden />
            </NavLink>
            <Avatar name={me.user.name} color={me.user.accentColor} size="sm" />
            <span className="hidden font-bold sm:inline">{me.user.name}</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void logout()}
              aria-label={t.nav.signOut}
              title={t.nav.signOut}
            >
              <LogOut className="size-5" aria-hidden />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>

      {/* Bottom navigation on phones: thumb-reachable, at most five items. */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label={t.nav.main}
      >
        <ul className="mx-auto flex max-w-md">
          {nav.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex h-16 flex-col items-center justify-center gap-0.5 text-xs font-bold text-ink-muted',
                    isActive && 'text-brand-600',
                  )
                }
              >
                <item.icon className="size-6" aria-hidden />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
