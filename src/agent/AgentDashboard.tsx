import { CalendarClock, FileCheck2, PhoneCall, Sparkles, TrendingUp, UserRound, XCircle } from 'lucide-react';
import type { Db, Profile } from '../types';
import TargetVsActual from '../components/TargetVsActual';
import { EmptyState, StatCard } from '../components/ui';
import { actualsFor, currentIstMonth, stageName, targetFor, visibleLeads } from '../utils/logic';

export default function AgentDashboard({ db, user, onOpenLeads, onOpenLead }: {
  db: Db; user: Profile; onOpenLeads: () => void; onOpenLead: (id: string) => void;
}) {
  const month = currentIstMonth();
  const leads = visibleLeads(db, user); // own leads only
  const byStageName = (name: string) => leads.filter((l) => stageName(db, l.stageId) === name).length;
  const kindOf = (l: (typeof leads)[number]) => db.stages.find((s) => s.id === l.stageId)?.kind;
  const inProgress = leads.filter((l) => kindOf(l) === 'open' && !['New', 'Contacted'].includes(stageName(db, l.stageId))).length;
  const upcoming = leads
    .filter((l) => l.nextFollowUp && kindOf(l) === 'open')
    .sort((a, b) => (a.nextFollowUp! < b.nextFollowUp! ? -1 : 1))
    .slice(0, 5);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">My Dashboard</h1>
        <p className="text-sm text-slate-500">{user.name} · {month} (IST)</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="My total leads" value={leads.length} icon={<UserRound className="h-5 w-5" />} onClick={onOpenLeads} />
        <StatCard label="New" value={byStageName('New')} icon={<Sparkles className="h-5 w-5" />} onClick={onOpenLeads} />
        <StatCard label="Contacted" value={byStageName('Contacted')} icon={<PhoneCall className="h-5 w-5" />} onClick={onOpenLeads} />
        <StatCard label="In progress" value={inProgress} icon={<TrendingUp className="h-5 w-5" />} onClick={onOpenLeads} />
        <StatCard label="Issued" value={byStageName('Policy Issued')} icon={<FileCheck2 className="h-5 w-5" />} onClick={onOpenLeads} />
        <StatCard label="Lost" value={byStageName('Lost')} icon={<XCircle className="h-5 w-5" />} onClick={onOpenLeads} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><CalendarClock className="h-5 w-5 text-emerald-700" /> Upcoming follow-ups</h2>
          {upcoming.length === 0 ? (
            <EmptyState title="No upcoming follow-ups" hint="Set a next follow-up date on a lead to see it here." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {upcoming.map((l) => (
                <li key={l.id}>
                  <button type="button" onClick={() => onOpenLead(l.id)} className="flex w-full items-center justify-between py-2.5 text-left hover:text-emerald-800">
                    <span className="font-medium">{l.name}</span>
                    <span className="text-sm text-slate-500">{l.nextFollowUp} · {stageName(db, l.stageId)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-3 font-semibold">My target vs actual — {month}</h2>
          <TargetVsActual target={targetFor(db, user.id, month)} actuals={actualsFor(db, user.id, month)} month={month} />
        </section>
      </div>
    </div>
  );
}
