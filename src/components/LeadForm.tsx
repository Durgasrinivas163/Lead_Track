import { useState } from 'react';
import type { Db, Lead, Profile } from '../types';
import type { LeadInput } from '../services/actions';
import { validateLeadInput } from '../utils/logic';
import { ErrorMessage, btnPrimary, btnSecondary, inputCls, labelCls } from './ui';

/** Add/edit lead form. `assignableAgents` = agents the actor may assign to
 *  (agent: only self; DO: own team; Master: everyone). */
export default function LeadForm({ db, actor, initial, assignableAgents, onSubmit, onCancel }: {
  db: Db;
  actor: Profile;
  initial?: Lead;
  assignableAgents: Profile[];
  onSubmit: (input: LeadInput) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    mobile: initial?.mobile ?? '',
    area: initial?.area ?? '',
    occupation: initial?.occupation ?? '',
    source: initial?.source ?? db.sources.find((s) => s.active)?.name ?? '',
    product: initial?.product ?? db.products.find((p) => p.active)?.name ?? '',
    expectedPremium: initial ? String(initial.expectedPremium) : '',
    notes: initial?.notes ?? '',
    nextFollowUp: initial?.nextFollowUp ?? '',
    agentId: initial?.agentId ?? (actor.role === 'agent' ? actor.id : assignableAgents[0]?.id ?? actor.id),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateLeadInput(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      onSubmit({
        name: form.name, mobile: form.mobile, area: form.area, occupation: form.occupation,
        source: form.source, product: form.product, expectedPremium: Number(form.expectedPremium),
        notes: form.notes, nextFollowUp: form.nextFollowUp || null, agentId: form.agentId,
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save the lead.');
    }
  };

  const field = (label: string, key: keyof typeof form, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className={labelCls} htmlFor={`lead-${key}`}>{label}</label>
      <input id={`lead-${key}`} className={inputCls} value={form[key]} onChange={set(key)} {...props} />
      {errors[key] && <p className="mt-1 text-xs font-medium text-red-700">{errors[key]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {submitError && <ErrorMessage message={submitError} />}
      <div className="grid gap-4 sm:grid-cols-2">
        {field('Customer name *', 'name', { placeholder: 'e.g. Ramesh Gupta', autoComplete: 'name' })}
        {field('Mobile number *', 'mobile', { placeholder: '10-digit mobile', inputMode: 'tel', autoComplete: 'tel' })}
        {field('Area', 'area', { placeholder: 'e.g. Anna Nagar' })}
        {field('Occupation', 'occupation', { placeholder: 'e.g. Shop Owner' })}
        <div>
          <label className={labelCls} htmlFor="lead-source">Lead source</label>
          <select id="lead-source" className={inputCls} value={form.source} onChange={set('source')}>
            {db.sources.filter((s) => s.active).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="lead-product">Product interest</label>
          <select id="lead-product" className={inputCls} value={form.product} onChange={set('product')}>
            {db.products.filter((p) => p.active).map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
          </select>
        </div>
        {field('Expected annual premium (₹) *', 'expectedPremium', { type: 'number', min: 0, step: 'any', placeholder: '25000' })}
        {field('Next follow-up date', 'nextFollowUp', { type: 'date' })}
        {actor.role !== 'agent' && (
          <div>
            <label className={labelCls} htmlFor="lead-agent">Assigned agent</label>
            <select id="lead-agent" className={inputCls} value={form.agentId} onChange={set('agentId')}>
              {assignableAgents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>
        )}
      </div>
      <div>
        <label className={labelCls} htmlFor="lead-notes">Notes</label>
        <textarea id="lead-notes" className={inputCls} rows={3} value={form.notes} onChange={set('notes')} placeholder="Anything useful about this customer…" />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={btnPrimary}>{initial ? 'Save changes' : 'Add lead'}</button>
        <button type="button" onClick={onCancel} className={btnSecondary}>Cancel</button>
      </div>
    </form>
  );
}
