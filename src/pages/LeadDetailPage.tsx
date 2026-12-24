import { useState } from 'react';
import { ArrowLeft, CalendarClock, History, MapPin, Pencil, Phone, StickyNote, Trash2, UserRound, UsersRound } from 'lucide-react';
import type { ActivityType, Db, Profile } from '../types';
import LeadForm from '../components/LeadForm';
import { ConfirmDialog, EmptyState, ErrorMessage, StageBadge, btnPrimary, btnSecondary, inputCls, labelCls } from '../components/ui';
import { addActivity, changeStage, deleteLead, setFollowUp, updateLead } from '../services/actions';
import { formatInr, getLeadInScope, sortedStages, stageName } from '../utils/logic';
import type { Mutate } from './shared';

const ACTIVITY_LABEL: Record<ActivityType, string> = {
  visit: 'Visit recorded',
  do_meeting: 'DO meeting completed',
  note: 'Note',
  followup: 'Follow-up updated',
};

export default function LeadDetailPage({ db, user, leadId, mutate, onBack }: {
  db: Db; user: Profile; leadId: string; mutate: Mutate; onBack: () => void;
}) {
  const lead = getLeadInScope(db, user, leadId);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [stageId, setStageId] = useState('');
  const [actualPremium, setActualPremium] = useState('');
  const [note, setNote] = useState('');
  const [followUp, setFollowUpDate] = useState('');
  const [error, setError] = useState('');

  if (!lead) {
    return (
      <div className="space-y-4">
        <button type="button" onClick={onBack} className={btnSecondary}><ArrowLeft className="h-4 w-4" /> Back to leads</button>
        <EmptyState title="Lead not found or access denied" hint="This lead does not exist, or it belongs to another team." />
      </div>
    );
  }

  const stage = db.stages.find((s) => s.id === lead.stageId);
  const agent = db.profiles.find((p) => p.id === lead.agentId);
  const doProfile = db.profiles.find((p) => p.id === lead.teamDoId);
  const history = db.history.filter((h) => h.leadId === lead.id).sort((a, b) => (a.changedAt < b.changedAt ? 1 : -1));
  const activities = db.activities.filter((a) => a.leadId === lead.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const nameOf = (id: string | null) => (id ? db.profiles.find((p) => p.id === id)?.name ?? '—' : '—');
  const targetStage = db.stages.find((s) => s.id === (stageId || lead.stageId));

  const run = (fn: (d: Db) => Db, msg: string) => {
    setError('');
    try { mutate(fn, msg); } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong.'); }
  };

  const assignableAgents = user.role === 'agent'
    ? [user]
    : db.profiles.filter((p) => p.active && p.role === 'agent' && (user.role === 'master_admin' || p.doId === user.id));

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className={btnSecondary}><ArrowLeft className="h-4 w-4" /> Back to leads</button>
      {error && <ErrorMessage message={error} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">{lead.name}</h1>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1"><Phone className="h-4 w-4" /> {lead.mobile}</span>
              {lead.area && <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {lead.area}</span>}
              <span className="inline-flex items-center gap-1"><UserRound className="h-4 w-4" /> Agent: {agent?.name ?? '—'}</span>
              <span className="inline-flex items-center gap-1"><UsersRound className="h-4 w-4" /> DO: {doProfile?.name ?? '—'}</span>
            </p>
          </div>
          <StageBadge name={stage?.name ?? 'Unknown'} kind={stage?.kind ?? 'open'} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          {[
            ['Occupation', lead.occupation || '—'],
            ['Lead source', lead.source || '—'],
            ['Product interest', lead.product || '—'],
            ['Expected annual premium', formatInr(lead.expectedPremium)],
            ['Actual annual premium', lead.actualPremium !== null ? formatInr(lead.actualPremium) : '—'],
            ['Next follow-up', lead.nextFollowUp ?? '—'],
            ['Created', lead.createdAt.slice(0, 10)],
            ['Lead ID', lead.id.slice(0, 8)],
          ].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-slate-50 px-3 py-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k}</dt>
              <dd className="mt-0.5 font-medium text-slate-800">{v}</dd>
            </div>
          ))}
        </dl>
        {lead.notes && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-950">{lead.notes}</p>}

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => setEditing((v) => !v)} className={btnSecondary}><Pencil className="h-4 w-4" /> Edit lead</button>
          <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50">
            <Trash2 className="h-4 w-4" /> Delete lead
          </button>
        </div>

        {editing && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <LeadForm db={db} actor={user} initial={lead} assignableAgents={assignableAgents}
              onCancel={() => setEditing(false)}
              onSubmit={(input) => { run((d) => updateLead(d, lead.id, input), 'Lead updated.'); setEditing(false); }} />
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-semibold">Update stage</h2>
          <div className="space-y-3">
            <div>
              <label className={labelCls} htmlFor="stage-select">Stage</label>
              <select id="stage-select" className={inputCls} value={stageId || lead.stageId} onChange={(e) => setStageId(e.target.value)}>
                {sortedStages(db).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            {targetStage?.kind === 'won' && (
              <div>
                <label className={labelCls} htmlFor="actual-premium">Actual annual premium (₹) *</label>
                <input id="actual-premium" type="number" min={0} step="any" className={inputCls}
                  value={actualPremium} onChange={(e) => setActualPremium(e.target.value)}
                  placeholder={lead.actualPremium ? String(lead.actualPremium) : 'e.g. 28500'} />
              </div>
            )}
            <button type="button" className={btnPrimary}
              onClick={() => run((d) => changeStage(d, user, lead.id, stageId || lead.stageId, actualPremium === '' ? null : Number(actualPremium)), 'Stage updated and history recorded.')}>
              Save stage
            </button>
          </div>

          <h2 className="mb-3 mt-6 flex items-center gap-2 font-semibold"><CalendarClock className="h-5 w-5 text-emerald-700" /> Next follow-up</h2>
          <div className="flex flex-wrap gap-2">
            <input type="date" aria-label="Next follow-up date" className={inputCls} style={{ width: 'auto' }} value={followUp} onChange={(e) => setFollowUpDate(e.target.value)} />
            <button type="button" className={btnSecondary}
              onClick={() => run((d) => setFollowUp(d, user, lead.id, followUp || null), 'Follow-up updated.')}>
              Save follow-up
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><StickyNote className="h-5 w-5 text-emerald-700" /> Record activity</h2>
          <label className={labelCls} htmlFor="activity-note">Note</label>
          <textarea id="activity-note" className={inputCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What happened?" />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} onClick={() => { run((d) => addActivity(d, user, lead.id, 'visit', note), 'Visit recorded.'); setNote(''); }}>Record visit</button>
            <button type="button" className={btnSecondary} onClick={() => { run((d) => addActivity(d, user, lead.id, 'do_meeting', note), 'DO meeting recorded as completed.'); setNote(''); }}>DO meeting completed</button>
            <button type="button" className={btnSecondary} onClick={() => { run((d) => addActivity(d, user, lead.id, 'note', note), 'Note added.'); setNote(''); }}>Add note</button>
          </div>
          <p className="mt-2 text-xs text-slate-500">Visits + completed DO meetings count toward the monthly meetings target.</p>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><History className="h-5 w-5 text-emerald-700" /> Stage history</h2>
          {history.length === 0 ? <EmptyState title="No stage history" /> : (
            <ul className="space-y-2 text-sm">
              {history.map((h) => (
                <li key={h.id} className="rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-medium">{h.oldStageId ? stageName(db, h.oldStageId) : 'Created'} → {stageName(db, h.newStageId)}</span>
                  <span className="block text-xs text-slate-500">by {nameOf(h.changedBy)} · {new Date(h.changedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-semibold">Activities</h2>
          {activities.length === 0 ? <EmptyState title="No activities yet" hint="Record a visit, DO meeting or note above." /> : (
            <ul className="space-y-2 text-sm">
              {activities.map((a) => (
                <li key={a.id} className="rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-medium">{ACTIVITY_LABEL[a.type]}</span>
                  {a.note && <span className="block text-slate-700">{a.note}</span>}
                  <span className="block text-xs text-slate-500">by {nameOf(a.createdBy)} · {new Date(a.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title="Delete this lead?"
          message={`"${lead.name}" and its stage history will be permanently deleted. This cannot be undone.`}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => { setConfirmDelete(false); mutate((d) => deleteLead(d, lead.id), 'Lead deleted.'); onBack(); }}
        />
      )}
    </div>
  );
}
