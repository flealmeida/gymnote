import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { createCloudRepository } from './cloudRepository';
import { AuthScreen } from './components/AuthScreen';
const App = lazy(() => import('./App').then(module => ({ default: module.App })));

export function Root() {
  const [user, setUser] = useState<User | null>();
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    if (!supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Keep this synchronous: calling Supabase from inside this callback can deadlock auth.
      setUser(previous => previous?.id === session?.user.id ? previous ?? null : session?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT') setRecovery(false);
    });
    return () => subscription.unsubscribe();
  }, []);
  const repository = useMemo(() => supabase && user ? createCloudRepository(supabase, user) : null, [user?.id]);
  if (!supabase) return <main className="app-shell loading-screen"><h1>Almost ready.</h1><p className="muted">This app needs its Supabase connection configured.</p></main>;
  if (user === undefined) return <main className="app-shell loading-screen"><h1>Opening your space…</h1></main>;
  if (!user || recovery) return <AuthScreen client={supabase} recovery={recovery} onRecovered={() => setRecovery(false)} />;
  const client = supabase;
  return <Suspense fallback={<main className="app-shell loading-screen"><h1>Opening your space…</h1></main>}><App key={user.id} cloudRepository={repository!} onSignOut={async () => {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
    setUser(null);
  }} /></Suspense>;
}
