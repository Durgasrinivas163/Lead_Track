import type { Db, Lead } from '../types';
import { formatInr, stageName } from '../utils/logic';
import { EmptyState, StageBadge } from './ui';

/** Leads: compact cards on mobile, compact table on desktop. */
export default function LeadTable({ db, leads, showAgent, onOpen }: {
  db: Db; leads: Lead[]; showAgent: boolean; onOpen: (id: string) => void;
}) {
  if (leads.length === 0) {
    return <EmptyState title="No leads found" hint="Add a lead or clear the search to see records here." />;
  }
  const agentName = (id: string) => db.profiles.find((p) => p.id === id)?.name ?? '—';
  const kind = (stageId: string) => db.stages.find((s) => s.id === stageId)?.kind ?? 'open';

  const th = 'whitespace-nowrap px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-emerald-900';
  const td = 'whitespace-nowrap px-3 py-2 align-middle';

  return (
    <>
      {/* Mobile cards (below md the bottom nav replaces the hamburger menu) */}
      <div className="space-y-2 md:hidden">
        {leads.map((l) => (
          <button key={l.id} type="button" onClick={() => onOpen(l.id)} className="w-full rounded-xl border border-slate-200 bg-white p-3 text-left shadow-sm active:bg-emerald-50">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 truncate font-semibold text-slate-900">{l.name}</p>
              <StageBadge name={stageName(db, l.stageId)} kind={kind(l.stageId)} />
            </div>
            <p className="mt-0.5 truncate text-[13px] tabular-nums text-slate-600">
              {l.mobile}{l.area ? ` · ${l.area}` : ''}
            </p>
            <p className="truncate text-[13px] text-slate-600">
              {l.product} <span className="text-slate-400">·</span> <span className="tabular-nums">{formatInr(l.expectedPremium)}</span> expected
            </p>
            {(showAgent || l.nextFollowUp) && (
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {showAgent && <span>Agent: {agentName(l.agentId)}</span>}
                {showAgent && l.nextFollowUp && <span> · </span>}
                {l.nextFollowUp && <span className="font-medium text-emerald-800">Follow-up: {l.nextFollowUp}</span>}
              </p>
            )}
          </button>
        ))}
      </div>

      {/* Desktop table: single-line cells, density collapses gracefully —
          Area/Follow-up appear at lg, Created at xl, table scrolls if needed. */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead className="bg-emerald-50">
            <tr>
              <th scope="col" className={th}>Customer</th>
              <th scope="col" className={th}>Mobile</th>
              <th scope="col" className={`${th} hidden lg:table-cell`}>Area</th>
              <th scope="col" className={th}>Product</th>
              <th scope="col" className={th}>Expected premium</th>
              <th scope="col" className={th}>Stage</th>
              {showAgent && <th scope="col" className={th}>Agent</th>}
              <th scope="col" className={`${th} hidden lg:table-cell`}>Follow-up</th>
              <th scope="col" className={`${th} hidden xl:table-cell`}>Created</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leads.map((l) => (
              <tr key={l.id} onClick={() => onOpen(l.id)} className="cursor-pointer hover:bg-emerald-50/60">
                <td className={`${td} max-w-[200px] truncate font-medium text-slate-900`}>{l.name}</td>
                <td className={`${td} tabular-nums`}>{l.mobile}</td>
                <td className={`${td} hidden lg:table-cell`}>{l.area || '—'}</td>
                <td className={td}>{l.product}</td>
                <td className={`${td} tabular-nums`}>{formatInr(l.expectedPremium)}</td>
                <td className={td}><StageBadge name={stageName(db, l.stageId)} kind={kind(l.stageId)} /></td>
                {showAgent && <td className={td}>{agentName(l.agentId)}</td>}
                <td className={`${td} hidden lg:table-cell`}>{l.nextFollowUp ?? '—'}</td>
                <td className={`${td} hidden tabular-nums xl:table-cell`}>{l.createdAt.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
