import { BadgeIndianRupee, FileCheck2, Target, UserRound, Users, UsersRound } from 'lucide-react';
import type { Db, Profile } from '../types';
import StageChart from '../components/StageChart';
import { ProgressBar, StatCard } from '../components/ui';
import { actualsFor, currentIstMonth, formatInr, pct, targetFor } from '../utils/logic';

export default function MasterDashboard({ db, onOpenLeads, onOpenTargets }: {
  db: Db; user: Profile; onOpenLeads: () => void; onOpenTargets: () => void;
}) {
  const month = currentIstMonth();
  const dos = db.profiles.filter((p) => p.role === 'do' && p.active);
  const agents = db.profiles.filter((p) => p.role === 'agent' && p.active);
  const wonIds = new Set(db.stages.filter((s) => s.kind === 'won').map((s) => s.id));
  const issued = db.leads.filter((l) => wonIds.has(l.stageId));
  const premium = issued.reduce((s, l) => s + (l.actualPremium ?? 0), 0);

  // Overall target performance across all agents, current IST month.
  const totals = agents.reduce(
    (acc, a) => {
      const t = targetFor(db, a.id, month);
      const act = actualsFor(db, a.id, month);
      return {
        tLeads: acc.tLeads + t.leads, aLeads: acc.aLeads + act.leads,
        tMeetings: acc.tMeetings + t.meetings, aMeetings: acc.aMeetings + act.meetings,
        tPolicies: acc.tPolicies + t.policies, aPolicies: acc.aPolicies + act.policies,
        tPremium: acc.tPremium + t.premium, aPremium: acc.aPremium + act.premium,
      };
    },
    { tLeads: 0, aLeads: 0, tMeetings: 0, aMeetings: 0, tPolicies: 0, aPolicies: 0, tPremium: 0, aPremium: 0 },
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Master Admin Dashboard</h1>
        <p className="text-sm text-slate-500">All Development Officers, agents, leads and targets · {month} (IST)</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Development Officers" value={dos.length} icon={<UsersRound className="h-5 w-5" />} />
        <StatCard label="Active agents" value={agents.length} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Total leads" value={db.leads.length} icon={<UserRound className="h-5 w-5" />} onClick={onOpenLeads} />
        <StatCard label="Issued policies" value={issued.length} icon={<FileCheck2 className="h-5 w-5" />} onClick={onOpenLeads} />
        <StatCard label="Actual premium" value={formatInr(premium)} icon={<BadgeIndianRupee className="h-5 w-5" />} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-3 font-semibold">Leads by stage</h2>
          <StageChart db={db} leads={db.leads} />
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Overall target performance — {month}</h2>
            <button type="button" onClick={onOpenTargets} className="inline-flex items-center gap-1 text-sm font-medium text-emerald-800 hover:underline">
              <Target className="h-4 w-4" /> Targets
            </button>
          </div>
          <div className="space-y-4">
            <ProgressBar label="Leads added" actual={totals.aLeads} target={totals.tLeads} />
            <ProgressBar label="Meetings held" actual={totals.aMeetings} target={totals.tMeetings} />
            <ProgressBar label="Policies issued" actual={totals.aPolicies} target={totals.tPolicies} />
            <ProgressBar label="Actual premium" actual={totals.aPremium} target={totals.tPremium} format={formatInr} />
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Policies achievement: {pct(totals.aPolicies, totals.tPolicies)}% ({totals.aPolicies} of {totals.tPolicies})
          </p>
        </section>
      </div>
    </div>
  );
}
