import { lazy, Suspense, useEffect, useMemo, useSyncExternalStore } from 'react';
import { createSessionClient, hasSupabaseConfig } from './supabase';
import { ACCOUNT_REGISTRY, createAccountManager } from './accountSessions';
import { createCloudRepository } from './cloudRepository';
import { AuthScreen } from './components/AuthScreen';
import { AccountSwitcher } from './components/AccountSwitcher';
const App = lazy(() => import('./App').then(module => ({ default: module.App })));
const params = new URLSearchParams(window.location.search);
const hasCallback = params.has('code') || params.has('error') || /(?:access_token|error)=/.test(window.location.hash);
const manager = hasSupabaseConfig ? createAccountManager(createSessionClient, localStorage, sessionStorage, hasCallback, params.get('auth_account') ?? undefined) : null;

export function Root() {
  if (!manager) return <main className="app-shell loading-screen"><h1>Almost ready.</h1><p className="muted">This app needs its Supabase connection configured.</p></main>;
  return <AccountRoot />;
}
function AccountRoot() {
  const accounts = manager!;
  const state = useSyncExternalStore(accounts.subscribe, accounts.getSnapshot);
  useEffect(() => {
    void accounts.start();
    const sync = (event: StorageEvent) => { if (event.key === ACCOUNT_REGISTRY) void accounts.syncRegistry(); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [accounts]);
  const active = state.active;
  const repository = useMemo(() => active ? createCloudRepository(active.client, active.user) : null, [active?.slot, active?.user.id, active?.client]);
  if (!state.ready) return <main className="app-shell loading-screen"><h1>Opening your account…</h1></main>;
  if (state.recovery && active) return <AuthScreen client={active.client} recovery onRecovered={accounts.finishRecovery} emailSlot={active.slot} onEmailLink={() => accounts.prepareEmailLink(active.slot)} />;
  if (state.login) return <>
    {state.error && <p className="auth-root-error form-error" role="alert">{state.error}</p>}
    <AuthScreen key={state.login.slot} client={state.login.client} onRecovered={accounts.finishRecovery} emailSlot={state.login.slot} onCancel={active ? accounts.cancelLogin : undefined} onEmailLink={() => accounts.prepareEmailLink(state.login!.slot)} />
  </>;
  if (!active || !repository) return <main className="app-shell loading-screen"><h1>Could not open your account.</h1><button className="primary" onClick={() => location.reload()}>Try again</button></main>;
  const choices = state.accounts.map(account => ({ slot: account.slot, email: account.user.email ?? 'Account' }));
  return <>
    {state.error && <p className="auth-root-error form-error" role="alert">{state.error}</p>}
    <AccountSwitcher accounts={choices} activeSlot={active.slot} onSwitch={accounts.switchAccount} />
    <Suspense fallback={<main className="app-shell loading-screen"><h1>Opening your account…</h1></main>}>
      <App key={`${active.slot}:${active.user.id}`} cloudRepository={repository} onSignOut={accounts.signOut}
        accounts={choices} activeSlot={active.slot} onSwitchAccount={accounts.switchAccount} onAddAccount={accounts.addAccount}
        onChangePassword={async (currentPassword, password) => {
          const { error } = await active.client.auth.updateUser({ current_password: currentPassword, password });
          if (error) throw error;
        }} />
    </Suspense>
  </>;
}
