import type { Db, Lead } from '../types';
import { formatInr, stageName } from '../utils/logic';
import { EmptyState, StageBadge } from './ui';

/** Leads: table on desktop, cards on mobile. */
export default function LeadTable({ db, leads, showAgent, onOpen }: {
  db: Db; leads: Lead[]; showAgent: boolean; onOpen: (id: string) => void;
}) {
  if (leads.length === 0) {
    return <EmptyState title="No leads found" hint="Add a lead or clear the search to see records here." />;
  }
  const agentName = (id: string) => db.profiles.find((p) => p.id === id)?.name ?? '—';
  const kind = (stageId: string) => db.stages.find((s) => s.id === stageId)?.kind ?? 'open';

  return (
    <>
      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {leads.map((l) => (
          <button key={l.id} type="button" onClick={() => onOpen(l.id)} className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-slate-900">{l.name}</p>
              <StageBadge name={stageName(db, l.stageId)} kind={kind(l.stageId)} />
            </div>
            <p className="mt-1 text-sm text-slate-600">{l.mobile}{l.area ? ` · ${l.area}` : ''}</p>
            <p className="text-sm text-slate-600">{l.product} · {formatInr(l.expectedPremium)} expected</p>
            {showAgent && <p className="text-xs text-slate-500">Agent: {agentName(l.agentId)}</p>}
            {l.nextFollowUp && <p className="text-xs font-medium text-emerald-800">Follow-up: {l.nextFollowUp}</p>}
          </button>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-emerald-50 text-xs uppercase tracking-wide text-emerald-900">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Mobile</th>
              <th className="px-4 py-3">Area</th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Expected premium</th>
              <th className="px-4 py-3">Stage</th>
              {showAgent && <th className="px-4 py-3">Agent</th>}
              <th className="px-4 py-3">Follow-up</th>
              <th className="px-4 py-3">Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leads.map((l) => (
              <tr key={l.id} onClick={() => onOpen(l.id)} className="cursor-pointer hover:bg-emerald-50/60">
                <td className="px-4 py-3 font-medium text-slate-900">{l.name}</td>
                <td className="px-4 py-3">{l.mobile}</td>
                <td className="px-4 py-3">{l.area || '—'}</td>
                <td className="px-4 py-3">{l.product}</td>
                <td className="px-4 py-3">{formatInr(l.expectedPremium)}</td>
                <td className="px-4 py-3"><StageBadge name={stageName(db, l.stageId)} kind={kind(l.stageId)} /></td>
                {showAgent && <td className="px-4 py-3">{agentName(l.agentId)}</td>}
                <td className="px-4 py-3">{l.nextFollowUp ?? '—'}</td>
                <td className="px-4 py-3">{l.createdAt.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
