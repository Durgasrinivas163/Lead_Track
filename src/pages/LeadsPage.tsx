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
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="min-w-0 truncate text-xl font-bold sm:text-2xl">
          {title}{' '}
          <span className="text-sm font-normal text-slate-500">{leads.length} lead{leads.length === 1 ? '' : 's'}</span>
        </h1>
        <button type="button" onClick={() => setAdding((v) => !v)} className={`${btnPrimary} shrink-0`} aria-expanded={adding}>

          <Plus className="h-4 w-4" aria-hidden />
          <span className="sm:hidden">Add</span><span className="hidden sm:inline">Add lead</span>
        </button>
      </div>

      {adding && (
        <section className="rounded-xl border border-emerald-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold">New lead <span className="font-normal text-slate-500">(starts in stage: New)</span></h2>
          <LeadForm
            db={db} actor={user} assignableAgents={assignableAgents}
            onCancel={() => setAdding(false)}
            onSubmit={(input) => { mutate((d) => addLead(d, user, input), 'Lead added in New stage.'); setAdding(false); }}
          />
        </section>
      )}

      {/* Search + stage stay on one row at every width. Widths live on the
          wrappers (select's inputCls carries w-full, which would otherwise
          override a width class on the select itself and crush the search). */}
      <div className="flex items-stretch gap-2">
        <label className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input className={`${inputCls} h-10 pl-9`} placeholder="Search name, mobile or area…" value={search}
            onChange={(e) => setSearch(e.target.value)} aria-label="Search leads" />
        </label>
        <div className="w-[36%] shrink-0 sm:w-52">
          <select className={`${inputCls} h-10`} value={stageId} onChange={(e) => setStageId(e.target.value)} aria-label="Filter by stage">
            <option value="">All stages</option>
            {sortedStages(db).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <LeadTable db={db} leads={leads} showAgent={user.role !== 'agent'} onOpen={onOpenLead} />
    </div>
  );
}
