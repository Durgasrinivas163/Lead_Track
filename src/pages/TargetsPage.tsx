import { useState } from 'react';
import type { Db, Profile } from '../types';
import TargetVsActual from '../components/TargetVsActual';
import { EmptyState, ErrorMessage, btnPrimary, inputCls, labelCls } from '../components/ui';
import { upsertTarget } from '../services/actions';
import { actualsFor, currentIstMonth, targetFor } from '../utils/logic';
import type { Mutate } from './shared';

/** Monthly targets. Master: all agents. DO: own agents (can set). Agent: own, read-only. */
export default function TargetsPage({ db, user, mutate }: { db: Db; user: Profile; mutate: Mutate }) {
  const [month, setMonth] = useState(currentIstMonth());
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { leads: string; meetings: string; policies: string; premium: string }>>({});

  const agents = user.role === 'agent'
    ? [user]
    : db.profiles.filter((p) => p.role === 'agent' && (user.role === 'master_admin' || p.doId === user.id));
  const canEdit = user.role !== 'agent';

  const draftFor = (agentId: string) => {
    if (drafts[agentId]) return drafts[agentId];
    const t = targetFor(db, agentId, month);
    return { leads: String(t.leads), meetings: String(t.meetings), policies: String(t.policies), premium: String(t.premium) };
  };

  const save = (agentId: string) => {
    const d = draftFor(agentId);
    setError('');
    try {
      mutate((db2) => upsertTarget(db2, agentId, month, {
        leads: Number(d.leads), meetings: Number(d.meetings),
        policies: Number(d.policies), premium: Number(d.premium),
      }), 'Monthly target saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save target.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">{user.role === 'agent' ? 'My Monthly Target' : 'Monthly Targets'}</h1>
          <p className="text-sm text-slate-500">Leads added · meetings held · policies issued · actual premium (IST month)</p>
        </div>
        <div>
          <label className={labelCls} htmlFor="target-month">Month</label>
          <input id="target-month" type="month" className={inputCls} value={month}
            onChange={(e) => { setMonth(e.target.value || currentIstMonth()); setDrafts({}); }} />
        </div>
      </div>
      {error && <ErrorMessage message={error} />}

      {agents.length === 0 ? (
        <EmptyState title="No agents yet" hint="Targets appear here once agents are added from the Team page." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {agents.map((agent) => {
            const draft = draftFor(agent.id);
            const setDraft = (k: keyof typeof draft) => (e: React.ChangeEvent<HTMLInputElement>) =>
              setDrafts((prev) => ({ ...prev, [agent.id]: { ...draftFor(agent.id), [k]: e.target.value } }));
            return (
              <section key={agent.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-3 font-semibold">{agent.name}{agent.active ? '' : ' (inactive)'}</h2>
                <TargetVsActual target={targetFor(db, agent.id, month)} actuals={actualsFor(db, agent.id, month)} month={month} />
                {canEdit && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {(['leads', 'meetings', 'policies', 'premium'] as const).map((k) => (
                        <div key={k}>
                          <label className={labelCls} htmlFor={`t-${agent.id}-${k}`}>{k === 'premium' ? 'Premium ₹' : k}</label>
                          <input id={`t-${agent.id}-${k}`} type="number" min={0} step="any" className={inputCls}
                            value={draft[k]} onChange={setDraft(k)} />
                        </div>
                      ))}
                    </div>
                    <button type="button" onClick={() => save(agent.id)} className={`${btnPrimary} mt-3`}>Save target</button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
