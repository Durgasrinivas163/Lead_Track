import type { ReactNode } from 'react';
import { LayoutDashboard, LogOut, Menu, Settings, Target, UserRound, Users, X } from 'lucide-react';
import { useState } from 'react';
import type { Profile } from '../types';
import { ROLE_LABEL } from '../types';

export type Route =
  | { name: 'dashboard' }
  | { name: 'leads' }
  | { name: 'lead'; id: string }
  | { name: 'targets' }
  | { name: 'team' }
  | { name: 'settings' };

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'dashboard': return '#/';
    case 'leads': return '#/leads';
    case 'lead': return `#/leads/${route.id}`;
    case 'targets': return '#/targets';
    case 'team': return '#/team';
    case 'settings': return '#/settings';
  }
}

export function hashToRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'leads' && parts[1]) return { name: 'lead', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'leads') return { name: 'leads' };
  if (parts[0] === 'targets') return { name: 'targets' };
  if (parts[0] === 'team') return { name: 'team' };
  if (parts[0] === 'settings') return { name: 'settings' };
  return { name: 'dashboard' };
}

const NAV = [
  { route: { name: 'dashboard' } as Route, label: 'Dashboard', icon: LayoutDashboard, adminOnly: false },
  { route: { name: 'leads' } as Route, label: 'Leads', icon: UserRound, adminOnly: false },
  { route: { name: 'targets' } as Route, label: 'Targets', icon: Target, adminOnly: false },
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
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => !n.adminOnly || user.role !== 'agent');
  const isActive = (r: Route) => r.name === route.name || (r.name === 'leads' && route.name === 'lead');

  const navList = (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {items.map(({ route: r, label, icon: Icon }) => (
        <button
          key={label}
          type="button"
          onClick={() => { onNavigate(r); setOpen(false); }}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
            isActive(r) ? 'bg-emerald-700 text-white' : 'text-slate-700 hover:bg-emerald-50'
          }`}
          aria-current={isActive(r) ? 'page' : undefined}
        >
          <Icon className="h-5 w-5" aria-hidden /> {label}
        </button>
      ))}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 font-bold text-white">L</span>
      <div>
        <p className="font-bold leading-tight text-slate-900">LeadTrack</p>
        <p className="text-xs leading-tight text-slate-500">Lead &amp; Target Tracking</p>
      </div>
    </div>
  );

  const userBox = (
    <div className="border-t border-slate-200 pt-3">
      <p className="truncate text-sm font-medium text-slate-800">{user.name}</p>
      <p className="text-xs text-slate-500">{ROLE_LABEL[user.role]}</p>
      {demoMode && <p className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">DEMO MODE</p>}
      <button type="button" onClick={onLogout} className="mt-3 flex w-full items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
        <LogOut className="h-4 w-4" aria-hidden /> Log out
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 border-r border-slate-200 bg-white p-5 md:flex">
        {brand}
        <div className="flex-1">{navList}</div>
        {userBox}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        {brand}
        <button type="button" onClick={() => setOpen((v) => !v)} aria-label={open ? 'Close menu' : 'Open menu'} className="rounded-lg border border-slate-300 p-2">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>
      {open && (
        <div className="border-b border-slate-200 bg-white p-4 md:hidden">
          {navList}
          <div className="mt-4">{userBox}</div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl px-4 py-6 md:pl-72 md:pr-6">
        {children}
      </main>
    </div>
  );
}
