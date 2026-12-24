import { useState } from 'react';
import { Plus, UserCheck, UserX } from 'lucide-react';
import type { Db, Profile, Role } from '../types';
import { ROLE_LABEL } from '../types';
import { ConfirmDialog, EmptyState, ErrorMessage, btnPrimary, btnSecondary, inputCls, labelCls } from '../components/ui';
import { addProfile, setProfileActive } from '../services/actions';
import { visibleProfiles } from '../utils/logic';
import type { Mutate } from './shared';

/** Team management. Master: DOs + agents. DO: own agents only. Agents never reach this page. */
export default function TeamPage({ db, user, mutate, demoMode }: {
  db: Db; user: Profile; mutate: Mutate; demoMode: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<Profile | null>(null);
  const [form, setForm] = useState({ name: '', email: '', password: 'Demo@123', role: 'agent' as Role, doId: '', authUuid: '' });

  const people = visibleProfiles(db, user).filter((p) => p.id !== user.id);
  const dos = db.profiles.filter((p) => p.role === 'do' && p.active);
  const doName = (p: Profile) => p.role === 'agent'
    ? db.profiles.find((x) => x.id === p.doId)?.name ?? '—'
    : p.role === 'do' ? 'Own team' : '—';

  const run = (fn: (d: Db) => Db, msg: string) => {
    setError('');
    try { mutate(fn, msg); return true; }
    catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong.'); return false; }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const role: Role = user.role === 'do' ? 'agent' : form.role;
    const doId = role === 'agent'
      ? (user.role === 'do' ? user.id : form.doId || user.id)
      : null;
    const ok = run((d) => addProfile(d, user, {
      name: form.name, email: form.email, role, doId,
      password: demoMode ? form.password : undefined,
      id: !demoMode && form.authUuid.trim() ? form.authUuid.trim() : undefined,
    }), `${ROLE_LABEL[role]} created.`);
    if (ok) { setAdding(false); setForm({ name: '', email: '', password: 'Demo@123', role: 'agent', doId: '', authUuid: '' }); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Team</h1>
          <p className="text-sm text-slate-500">
            {user.role === 'master_admin' ? 'All Development Officers and agents' : 'Agents in your team only'}
          </p>
        </div>
        <button type="button" onClick={() => setAdding((v) => !v)} className={btnPrimary}>
          <Plus className="h-4 w-4" aria-hidden /> {user.role === 'master_admin' ? 'Add user' : 'Add agent'}
        </button>
      </div>
      {error && <ErrorMessage message={error} />}

      {adding && (
        <form onSubmit={submit} className="space-y-4 rounded-xl border border-emerald-200 bg-white p-5 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="team-name">Name *</label>
              <input id="team-name" required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className={labelCls} htmlFor="team-email">Email *</label>
              <input id="team-email" type="email" required className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            {user.role === 'master_admin' && (
              <div>
                <label className={labelCls} htmlFor="team-role">Role</label>
                <select id="team-role" className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                  <option value="agent">Agent</option>
                  <option value="do">Development Officer</option>
                </select>
              </div>
            )}
            {user.role === 'master_admin' && form.role === 'agent' && (
              <div>
                <label className={labelCls} htmlFor="team-do">Development Officer</label>
                <select id="team-do" className={inputCls} value={form.doId} onChange={(e) => setForm({ ...form, doId: e.target.value })}>
                  <option value="">Master Admin (own agent)</option>
                  {dos.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
            )}
            {demoMode ? (
              <div>
                <label className={labelCls} htmlFor="team-password">Demo password</label>
                <input id="team-password" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
            ) : (
              <div>
                <label className={labelCls} htmlFor="team-uuid">Supabase Auth user UUID *</label>
                <input id="team-uuid" className={inputCls} value={form.authUuid} onChange={(e) => setForm({ ...form, authUuid: e.target.value })}
                  placeholder="Create the Auth user first, paste its UUID" />
                <p className="mt-1 text-xs text-slate-500">In Supabase mode, first create the user in Authentication → Users with the same email, then paste their UUID here.</p>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary}>Create</button>
            <button type="button" onClick={() => setAdding(false)} className={btnSecondary}>Cancel</button>
          </div>
        </form>
      )}

      {people.length === 0 ? (
        <EmptyState title="No team members yet" hint="Add your first agent to get started." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="bg-emerald-50 text-xs uppercase tracking-wide text-emerald-900">
              <tr><th className="whitespace-nowrap px-3 py-2">Name</th><th className="whitespace-nowrap px-3 py-2">Email</th><th className="whitespace-nowrap px-3 py-2">Role</th><th className="whitespace-nowrap px-3 py-2">Team</th><th className="whitespace-nowrap px-3 py-2">Status</th><th className="whitespace-nowrap px-3 py-2">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {people.map((p) => (
                <tr key={p.id} className={p.active ? '' : 'opacity-50'}>
                  <td className="whitespace-nowrap px-3 py-2 font-medium">{p.name}</td>
                  <td className="whitespace-nowrap px-3 py-2">{p.email}</td>
                  <td className="whitespace-nowrap px-3 py-2">{ROLE_LABEL[p.role]}</td>
                  <td className="whitespace-nowrap px-3 py-2">{doName(p)}</td>
                  <td className="whitespace-nowrap px-3 py-2">{p.active ? 'Active' : 'Inactive'}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    {p.active ? (
                      <button type="button" onClick={() => setConfirm(p)} className="inline-flex items-center gap-1 font-medium text-red-700 hover:underline">
                        <UserX className="h-4 w-4" /> Deactivate
                      </button>
                    ) : (
                      <button type="button" onClick={() => run((d) => setProfileActive(d, user, p.id, true), `${p.name} reactivated.`)} className="inline-flex items-center gap-1 font-medium text-emerald-800 hover:underline">
                        <UserCheck className="h-4 w-4" /> Reactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          title="Deactivate user?"
          message={`${confirm.name} will no longer be able to log in. Their leads and history are kept.`}
          confirmLabel="Deactivate"
          onCancel={() => setConfirm(null)}
          onConfirm={() => { run((d) => setProfileActive(d, user, confirm.id, false), `${confirm.name} deactivated.`); setConfirm(null); }}
        />
      )}
    </div>
  );
}
