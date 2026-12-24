import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Db, Profile } from '../types';
import { ErrorMessage, btnPrimary, inputCls } from '../components/ui';
import { addRefItem, toggleRefItem } from '../services/actions';
import { sortedStages } from '../utils/logic';
import type { Mutate } from './shared';

/** Master Admin: products & lead sources. DO: read-only view of stages/products/sources. */
export default function SettingsPage({ db, user, mutate, demoMode, onResetDemo }: {
  db: Db; user: Profile; mutate: Mutate; demoMode: boolean; onResetDemo?: () => void;
}) {
  const [error, setError] = useState('');
  const [names, setNames] = useState({ products: '', sources: '' });
  const isMaster = user.role === 'master_admin';

  const run = (fn: (d: Db) => Db, msg: string) => {
    setError('');
    try { mutate(fn, msg); } catch (err) { setError(err instanceof Error ? err.message : 'Something went wrong.'); }
  };

  const refSection = (title: string, kind: 'products' | 'sources') => (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-3 font-semibold">{title}</h2>
      <ul className="divide-y divide-slate-100 text-sm">
        {db[kind].map((item) => (
          <li key={item.id} className={`flex items-center justify-between py-2 ${item.active ? '' : 'opacity-50'}`}>
            <span className="font-medium">{item.name}</span>
            {isMaster && (
              <button type="button" className="font-medium text-emerald-800 hover:underline"
                onClick={() => run((d) => toggleRefItem(d, user, kind, item.id), `${item.name} ${item.active ? 'deactivated' : 'activated'}.`)}>
                {item.active ? 'Deactivate' : 'Activate'}
              </button>
            )}
          </li>
        ))}
      </ul>
      {isMaster && (
        <form className="mt-3 flex gap-2" onSubmit={(e) => {
          e.preventDefault();
          run((d) => addRefItem(d, user, kind, names[kind]), 'Added.');
          setNames((n) => ({ ...n, [kind]: '' }));
        }}>
          <input aria-label={`New ${title.toLowerCase()} entry`} className={inputCls} placeholder={`New ${title.toLowerCase()}…`}
            value={names[kind]} onChange={(e) => setNames((n) => ({ ...n, [kind]: e.target.value }))} />
          <button type="submit" className={btnPrimary}><Plus className="h-4 w-4" /> Add</button>
        </form>
      )}
    </section>
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Settings</h1>
        <p className="text-sm text-slate-500">{isMaster ? 'Manage products and lead sources' : 'Products, sources and lead stages (read-only)'}</p>
      </div>
      {error && <ErrorMessage message={error} />}
      <div className="grid gap-4 lg:grid-cols-2">
        {refSection('Products', 'products')}
        {refSection('Lead sources', 'sources')}
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-2 font-semibold">Lead stages</h2>
        <p className="text-sm text-slate-600">{sortedStages(db).map((s) => s.name).join(' → ')}</p>
      </section>
      {demoMode && onResetDemo && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="font-semibold text-amber-900">Demo mode</h2>
          <p className="mt-1 text-sm text-amber-900">Dummy data stored in this browser only. Production uses Supabase Auth + Row Level Security.</p>
          <button type="button" onClick={onResetDemo} className="mt-3 rounded-lg border border-amber-400 bg-white px-4 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100">
            Reset demo data
          </button>
        </section>
      )}
    </div>
  );
}
