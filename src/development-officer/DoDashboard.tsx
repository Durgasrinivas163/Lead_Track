import { FileCheck2, UserRound, Users } from 'lucide-react';
import type { Db, Profile } from '../types';
import StageChart from '../components/StageChart';
import TargetVsActual from '../components/TargetVsActual';
import { EmptyState, StatCard } from '../components/ui';
import { actualsFor, currentIstMonth, pct, targetFor, visibleLeads } from '../utils/logic';

export default function DoDashboard({ db, user, onOpenLeads, onOpenTargets }: {
  db: Db; user: Profile; onOpenLeads: () => void; onOpenTargets: () => void;
}) {
  const month = currentIstMonth();
  const agents = db.profiles.filter((p) => p.role === 'agent' && p.doId === user.id);
  const activeAgents = agents.filter((a) => a.active);
  const leads = visibleLeads(db, user); // own team only
  const wonIds = new Set(db.stages.filter((s) => s.kind === 'won').map((s) => s.id));
  const issued = leads.filter((l) => wonIds.has(l.stageId));

  const teamTarget = activeAgents.reduce(
    (acc, a) => {
      const t = targetFor(db, a.id, month);
      return { ...acc, leads: acc.leads + t.leads, meetings: acc.meetings + t.meetings, policies: acc.policies + t.policies, premium: acc.premium + t.premium };
    },
    { id: '', agentId: user.id, month, leads: 0, meetings: 0, policies: 0, premium: 0 },
  );
  const teamActuals = activeAgents.reduce(
    (acc, a) => {
      const act = actualsFor(db, a.id, month);
      return { leads: acc.leads + act.leads, meetings: acc.meetings + act.meetings, policies: acc.policies + act.policies, premium: acc.premium + act.premium };
    },
    { leads: 0, meetings: 0, policies: 0, premium: 0 },
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Development Officer Dashboard</h1>
        <p className="text-sm text-slate-500">{user.name} · your team only · {month} (IST)</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Team agents" value={activeAgents.length} sub={`${agents.length} total`} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Team leads" value={leads.length} icon={<UserRound className="h-5 w-5" />} onClick={onOpenLeads} />
        <StatCard label="Issued policies" value={issued.length} icon={<FileCheck2 className="h-5 w-5" />} onClick={onOpenLeads} />
        <StatCard label="Policies achievement" value={`${pct(teamActuals.policies, teamTarget.policies)}%`}
          sub={`${teamActuals.policies} of ${teamTarget.policies} this month`} onClick={onOpenTargets} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-3 font-semibold">Team leads by stage</h2>
          <StageChart db={db} leads={leads} />
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-3 font-semibold">Team target vs actual — {month}</h2>
          <TargetVsActual target={teamTarget} actuals={teamActuals} month={month} />
        </section>
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="mb-3 font-semibold">Individual agent performance — {month}</h2>
        {agents.length === 0 ? (
          <EmptyState title="No agents in your team yet" hint="Add agents from the Team page." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="py-2 pr-3">Agent</th><th className="py-2 pr-3">Leads</th><th className="py-2 pr-3">Meetings</th><th className="py-2 pr-3">Policies</th><th className="py-2">Achievement</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agents.map((a) => {
                  const act = actualsFor(db, a.id, month);
                  const t = targetFor(db, a.id, month);
                  return (
                    <tr key={a.id} className={a.active ? '' : 'opacity-50'}>
                      <td className="py-2 pr-3 font-medium">{a.name}{a.active ? '' : ' (inactive)'}</td>
                      <td className="py-2 pr-3">{act.leads} / {t.leads}</td>
                      <td className="py-2 pr-3">{act.meetings} / {t.meetings}</td>
                      <td className="py-2 pr-3">{act.policies} / {t.policies}</td>
                      <td className="py-2 font-semibold text-emerald-800">{pct(act.policies, t.policies)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
