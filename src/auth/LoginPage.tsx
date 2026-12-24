import { useState } from 'react';
import { LogIn, RotateCcw } from 'lucide-react';
import { ErrorMessage, btnPrimary, inputCls, labelCls } from '../components/ui';

const DEMO_ACCOUNTS = [
  { label: 'Master Admin', email: 'master@leadtrack.demo' },
  { label: 'DO-A', email: 'doa@leadtrack.demo' },
  { label: 'DO-B', email: 'dob@leadtrack.demo' },
  { label: 'Agent A1', email: 'a1@leadtrack.demo' },
  { label: 'Agent B1', email: 'b1@leadtrack.demo' },
];

export default function LoginPage({ demoMode, onLogin, onResetDemo }: {
  demoMode: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
  onResetDemo?: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-emerald-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-emerald-100 bg-white p-6 shadow-lg sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-lg font-bold text-white">L</span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">LeadTrack</h1>
            <p className="text-sm text-slate-500">Lead &amp; Target Tracking Portal</p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {error && <ErrorMessage message={error} />}
          <div>
            <label className={labelCls} htmlFor="login-email">Email</label>
            <input id="login-email" type="email" required autoComplete="email" className={inputCls}
              value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label className={labelCls} htmlFor="login-password">Password</label>
            <input id="login-password" type="password" required autoComplete="current-password" className={inputCls}
              value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <button type="submit" disabled={busy} className={`${btnPrimary} w-full justify-center py-2.5`}>
            <LogIn className="h-4 w-4" aria-hidden /> {busy ? 'Signing in…' : 'Log in'}
          </button>
          <p className="text-center text-xs text-slate-500">
            No public sign-up. Accounts are created by the Master Admin or your Development Officer.
          </p>
        </form>

        {demoMode && (
          <div className="mt-6 rounded-xl bg-amber-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Demo mode — dummy data only</p>
            <p className="mt-1 text-sm text-amber-900">Password for every demo account: <code className="font-semibold">Demo@123</code></p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((a) => (
                <button key={a.email} type="button"
                  onClick={() => { setEmail(a.email); setPassword('Demo@123'); setError(''); }}
                  className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100">
                  {a.label}
                </button>
              ))}
            </div>
            {onResetDemo && (
              <button type="button" onClick={onResetDemo} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-amber-900 underline">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reset demo data
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
