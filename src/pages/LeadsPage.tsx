import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import type { Db, Profile } from '../types';
import LeadForm from '../components/LeadForm';
import LeadTable from '../components/LeadTable';
import { btnPrimary, inputCls } from '../components/ui';
import { addLead } from '../services/actions';
import { sortedStages, visibleLeads } from '../utils/logic';
import type { Mutate } from './shared';

export default function LeadsPage({ db, user, mutate, onOpenLead }: {
  db: Db; user: Profile; mutate: Mutate; onOpenLead: (id: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [stageId, setStageId] = useState('');
  const [adding, setAdding] = useState(false);

  const leads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleLeads(db, user)
      .filter((l) => !stageId || l.stageId === stageId)
      .filter((l) => !q || `${l.name} ${l.mobile} ${l.area}`.toLowerCase().includes(q))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }, [db, user, search, stageId]);

  const assignableAgents = user.role === 'agent'
    ? [user]
    : db.profiles.filter((p) => p.active && (p.role === 'agent' && (user.role === 'master_admin' || p.doId === user.id)));

  const title = user.role === 'agent' ? 'My Leads' : user.role === 'do' ? 'Team Leads' : 'All Leads';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-sm text-slate-500">{leads.length} lead{leads.length === 1 ? '' : 's'}</p>
        </div>
        <button type="button" onClick={() => setAdding((v) => !v)} className={btnPrimary}>
          <Plus className="h-4 w-4" aria-hidden /> Add lead
        </button>
      </div>

      {adding && (
        <section className="rounded-xl border border-emerald-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold">New lead <span className="font-normal text-slate-500">(starts in stage: New)</span></h2>
          <LeadForm
            db={db} actor={user} assignableAgents={assignableAgents}
            onCancel={() => setAdding(false)}
            onSubmit={(input) => { mutate((d) => addLead(d, user, input), 'Lead added in New stage.'); setAdding(false); }}
          />
        </section>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden />
          <input className={`${inputCls} pl-9`} placeholder="Search name, mobile or area…" value={search}
            onChange={(e) => setSearch(e.target.value)} aria-label="Search leads" />
        </label>
        <select className={`${inputCls} sm:w-56`} value={stageId} onChange={(e) => setStageId(e.target.value)} aria-label="Filter by stage">
          <option value="">All stages</option>
          {sortedStages(db).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      <LeadTable db={db} leads={leads} showAgent={user.role !== 'agent'} onOpen={onOpenLead} />
    </div>
  );
}
