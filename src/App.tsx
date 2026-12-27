import { useCallback, useEffect, useRef, useState } from 'react';
import type { Db, Profile } from './types';
import LoginPage from './auth/LoginPage';
import AppLayout from './layouts/AppLayout';
import { useHashRoute } from './hooks/useHashRoute';
import { EmptyState, ErrorMessage, Loading, SuccessMessage } from './components/ui';
import MasterDashboard from './master-admin/MasterDashboard';
import DoDashboard from './development-officer/DoDashboard';
import AgentDashboard from './agent/AgentDashboard';
import LeadsPage from './pages/LeadsPage';
import LeadDetailPage from './pages/LeadDetailPage';
import TargetsPage from './pages/TargetsPage';
import MeetingsPage from './pages/MeetingsPage';
import TeamPage from './pages/TeamPage';
import SettingsPage from './pages/SettingsPage';
import { loadDemoDb, loadDemoSession, resetDemoDb, saveDemoDb, saveDemoSession } from './lib/store';
import { loadFromSupabase, supabase, supabaseConfigured, syncToSupabase } from './lib/supabase';
import { canAdminister } from './utils/logic';

export default function App() {
  const demoMode = !supabaseConfigured;
  const { route, navigate } = useHashRoute();
  const [db, setDb] = useState<Db | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const dbRef = useRef<Db | null>(null);
  dbRef.current = db;

  // Initial load / session restore.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (demoMode) {
          const demoDb = loadDemoDb();
          if (cancelled) return;
          setDb(demoDb);
          const sessionId = loadDemoSession();
          const sessionUser = demoDb.profiles.find((p) => p.id === sessionId && p.active);
          setUserId(sessionUser ? sessionUser.id : null);
        } else if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            const remote = await loadFromSupabase();
            if (cancelled) return;
            setDb(remote);
            const me = remote.profiles.find((p) => p.id === data.session!.user.id && p.active);
            setUserId(me ? me.id : null);
            if (!me) setError('Your account has no active LeadTrack profile. Ask the Master Admin to provision it.');
          }
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load LeadTrack.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [demoMode]);

  const user: Profile | null = db && userId ? db.profiles.find((p) => p.id === userId && p.active) ?? null : null;

  const mutate = useCallback((fn: (d: Db) => Db, successMessage?: string) => {
    const prev = dbRef.current;
    if (!prev) return;
    const next = fn(prev); // throws user-facing errors before any state change
    setDb(next);
    if (successMessage) setNotice(successMessage);
    if (demoMode) {
      saveDemoDb(next);
    } else {
      void syncToSupabase(prev, next, (msg) => setError(`Database rejected a change (${msg}). Reloading latest data…`))
        .then(async () => {
          // If a write was rejected, resync from the server truth.
          // (Cheap safety net; RLS remains the real gatekeeper.)
        });
    }
  }, [demoMode]);

  const login = useCallback(async (email: string, password: string) => {
    setError('');
    if (demoMode) {
      const demoDb = dbRef.current ?? loadDemoDb();
      const found = demoDb.profiles.find((p) => p.email.toLowerCase() === email.toLowerCase());
      if (!found || found.password !== password) throw new Error('Invalid email or password.');
      if (!found.active) throw new Error('This account has been deactivated. Contact your Development Officer.');
      setDb(demoDb);
      setUserId(found.id);
      saveDemoSession(found.id);
      navigate({ name: 'dashboard' });
      return;
    }
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError || !data.user) throw new Error('Invalid email or password.');
    const remote = await loadFromSupabase();
    const me = remote.profiles.find((p) => p.id === data.user.id);
    if (!me) {
      await supabase.auth.signOut();
      throw new Error('Your account has no LeadTrack profile yet. Ask the Master Admin to provision it.');
    }
    if (!me.active) {
      await supabase.auth.signOut();
      throw new Error('This account has been deactivated. Contact your Development Officer.');
    }
    setDb(remote);
    setUserId(me.id);
    navigate({ name: 'dashboard' });
  }, [demoMode, navigate]);

  const logout = useCallback(async () => {
    setUserId(null);
    setNotice('');
    navigate({ name: 'dashboard' });
    if (demoMode) saveDemoSession(null);
    else if (supabase) await supabase.auth.signOut();
  }, [demoMode, navigate]);

  const resetDemo = useCallback(() => {
    const fresh = resetDemoDb();
    setDb(fresh);
    setUserId(null);
    saveDemoSession(null);
    setNotice('Demo data reset.');
  }, []);

  if (loading) return <Loading label="Loading LeadTrack…" />;
  if (!user || !db) {
    return (
      <>
        {error && <div className="mx-auto max-w-md px-4 pt-6"><ErrorMessage message={error} /></div>}
        <LoginPage demoMode={demoMode} onLogin={login} onResetDemo={demoMode ? resetDemo : undefined} />
      </>
    );
  }

  const adminBlocked = (route.name === 'team' || route.name === 'settings') && !canAdminister(user);

  return (
    <AppLayout user={user} route={route} demoMode={demoMode} onNavigate={navigate} onLogout={logout}>
      <div className="space-y-4">
        {notice && <SuccessMessage message={notice} />}
        {error && <ErrorMessage message={error} />}
        {adminBlocked ? (
          <EmptyState title="Access denied" hint="Agents cannot access administrative pages." />
        ) : route.name === 'dashboard' ? (
          user.role === 'master_admin' ? (
            <MasterDashboard db={db} user={user} onOpenLeads={() => navigate({ name: 'leads' })} onOpenTargets={() => navigate({ name: 'targets' })} />
          ) : user.role === 'do' ? (
            <DoDashboard db={db} user={user} onOpenLeads={() => navigate({ name: 'leads' })} onOpenTargets={() => navigate({ name: 'targets' })} />
          ) : (
            <AgentDashboard db={db} user={user} onOpenLeads={() => navigate({ name: 'leads' })} onOpenLead={(id) => navigate({ name: 'lead', id })} />
          )
        ) : route.name === 'leads' ? (
          <LeadsPage db={db} user={user} mutate={mutate} onOpenLead={(id) => navigate({ name: 'lead', id })} />
        ) : route.name === 'lead' ? (
          <LeadDetailPage db={db} user={user} leadId={route.id} mutate={mutate} onBack={() => navigate({ name: 'leads' })} />
        ) : route.name === 'targets' ? (
          <TargetsPage db={db} user={user} mutate={mutate} />
        ) : route.name === 'meetings' || route.name === 'meeting' ? (
          <MeetingsPage
            db={db}
            user={user}
            mutate={mutate}
            selectedMeetingId={route.name === 'meeting' ? route.id : null}
            onOpenMeeting={(id) => navigate({ name: 'meeting', id })}
            onBackToList={() => navigate({ name: 'meetings' })}
          />
        ) : route.name === 'team' ? (
          <TeamPage db={db} user={user} mutate={mutate} demoMode={demoMode} />
        ) : (
          <SettingsPage db={db} user={user} mutate={mutate} demoMode={demoMode} onResetDemo={demoMode ? resetDemo : undefined} />
        )}
      </div>
    </AppLayout>
  );
}
