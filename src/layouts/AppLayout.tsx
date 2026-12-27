import type { ReactNode } from 'react';
import { CalendarDays, LayoutDashboard, LogOut, Settings, Target, UserRound, Users } from 'lucide-react';
import type { Profile } from '../types';
import { ROLE_LABEL } from '../types';
import InstallPrompt from '../components/InstallPrompt';
import Logo from '../components/Logo';

export type Route =
  | { name: 'dashboard' }
  | { name: 'leads' }
  | { name: 'lead'; id: string }
  | { name: 'targets' }
  | { name: 'meetings' }
  | { name: 'meeting'; id: string }
  | { name: 'team' }
  | { name: 'settings' };

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'dashboard': return '#/';
    case 'leads': return '#/leads';
    case 'lead': return `#/leads/${route.id}`;
    case 'targets': return '#/targets';
    case 'meetings': return '#/meetings';
    case 'meeting': return `#/meetings/${route.id}`;
    case 'team': return '#/team';
    case 'settings': return '#/settings';
  }
}

export function hashToRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'leads' && parts[1]) return { name: 'lead', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'leads') return { name: 'leads' };
  if (parts[0] === 'targets') return { name: 'targets' };
  if (parts[0] === 'meetings' && parts[1]) return { name: 'meeting', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'meetings') return { name: 'meetings' };
  if (parts[0] === 'team') return { name: 'team' };
  if (parts[0] === 'settings') return { name: 'settings' };
  return { name: 'dashboard' };
}

const NAV = [
  { route: { name: 'dashboard' } as Route, label: 'Dashboard', icon: LayoutDashboard, adminOnly: false },
  { route: { name: 'leads' } as Route, label: 'Leads', icon: UserRound, adminOnly: false },
  { route: { name: 'targets' } as Route, label: 'Targets', icon: Target, adminOnly: false },
  { route: { name: 'meetings' } as Route, label: 'Meetings', icon: CalendarDays, adminOnly: false },
  { route: { name: 'team' } as Route, label: 'Team', icon: Users, adminOnly: true },
  { route: { name: 'settings' } as Route, label: 'Settings', icon: Settings, adminOnly: true },
];

export default function AppLayout({ user, route, demoMode, onNavigate, onLogout, children }: {
  user: Profile;
  route: Route;
  demoMode: boolean;
  onNavigate: (r: Route) => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const items = NAV.filter((n) => !n.adminOnly || user.role !== 'agent');
  const isActive = (r: Route) =>
    r.name === route.name
    || (r.name === 'leads' && route.name === 'lead')
    || (r.name === 'meetings' && route.name === 'meeting');
  const initials = user.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  const brand = (compact = false) => (
    <div className="flex min-w-0 items-center gap-2">
      <Logo className={`shrink-0 ${compact ? 'h-8 w-8' : 'h-9 w-9'}`} />
      <div className="min-w-0 leading-tight">
        <p className="truncate text-[15px] font-bold text-slate-900">LeadTrack</p>
        {!compact && <p className="truncate text-[11px] text-slate-500">Lead &amp; Target Tracking</p>}
      </div>
    </div>
  );

  const demoBadge = demoMode && (
    <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">DEMO</span>
  );

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      {/* Desktop sidebar — fixed 240px, content offset is exactly this width (no dead gaps). */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-slate-200 bg-white px-3 py-4 md:flex">
        {brand()}
        <nav className="mt-5 flex flex-1 flex-col gap-0.5" aria-label="Main">
          {items.map(({ route: r, label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(r)}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium ${
                isActive(r) ? 'bg-emerald-700 text-white' : 'text-slate-700 hover:bg-emerald-50'
              }`}
              aria-current={isActive(r) ? 'page' : undefined}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden /> {label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-2 border-t border-slate-200 pt-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800" aria-hidden>{initials}</span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-slate-800">
              <span className="truncate">{user.name}</span> {demoBadge}
            </p>
            <p className="truncate text-[11px] text-slate-500">{ROLE_LABEL[user.role]}</p>
          </div>
          <button type="button" onClick={onLogout} aria-label="Log out" title="Log out" className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50">
            <LogOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </aside>

      {/* Content column: offset = sidebar width only; centering applies inside it. */}
      <div className="md:pl-60">
        {/* Mobile top bar — slim, no hamburger: navigation lives in the bottom bar. */}
        <header className="sticky top-0 z-40 flex h-12 items-center justify-between border-b border-slate-200 bg-white/95 px-3 backdrop-blur md:hidden">
          {brand(true)}
          <div className="flex items-center gap-2">
            {demoBadge}
            <button type="button" onClick={onLogout} aria-label="Log out" className="rounded-lg border border-slate-200 p-2 text-slate-600">
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-3 pb-24 pt-3 sm:px-5 sm:pt-5 md:pb-6">
          {children}
        </main>
      </div>

      {/* Mobile / PWA bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="Main"
      >
        <div className="grid" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {items.map(({ route: r, label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => onNavigate(r)}
              aria-current={isActive(r) ? 'page' : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-medium ${
                isActive(r) ? 'text-emerald-700' : 'text-slate-500'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden />
              <span className="max-w-full truncate">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <InstallPrompt />
    </div>
  );
}
