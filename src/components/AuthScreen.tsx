import { useState, type FormEvent } from 'react';
import { Dumbbell, Eye, EyeOff } from 'lucide-react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { accountEmailRedirect } from '../authRedirect';

export function AuthScreen({ client, recovery = false, onRecovered, onCancel, onEmailLink, emailSlot }: { client: SupabaseClient; recovery?: boolean; onRecovered: () => void; onCancel?: () => void; onEmailLink?: () => void; emailSlot?: string }) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const signup = mode === 'signup' && !recovery;
  function changeMode(next: typeof mode) { setMode(next); setPassword(''); setError(''); setMessage(''); setVisible(false); }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const redirectTo = accountEmailRedirect(window.location.href, emailSlot);
      if (recovery) {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        setPassword(''); onRecovered();
      } else if (mode === 'reset') {
        onEmailLink?.();
        const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo });
        if (error) throw error;
        setMessage('If an account exists for this email, a password reset link is on its way.');
      } else if (signup) {
        if (!name.trim()) throw new Error('Enter your name.');
        onEmailLink?.();
        const { data, error } = await client.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim() }, emailRedirectTo: redirectTo } });
        if (error) throw error;
        if (!data.session) { setPassword(''); setMessage('Check your email to confirm your account, then sign in.'); }
      } else {
        const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not connect. Please try again.'); }
    finally { setBusy(false); }
  }
  const title = recovery ? 'A fresh password.' : mode === 'reset' ? 'Back to your space.' : signup ? 'Make it yours.' : 'Good to see you.';
  return <main className="app-shell auth-screen">
    <div className="brand"><span className="brand-mark"><Dumbbell size={17} /></span>gym note<span className="brand-dot">.</span></div>
    <section className="auth-panel glass">
      <p className="muted small">{onCancel ? 'ADD ANOTHER ACCOUNT' : 'YOUR GYM NOTE'}</p><h1>{title}</h1>
      <p className="muted auth-intro">{recovery ? 'Choose a new password for your account.' : mode === 'reset' ? 'We’ll email you a link to reset your password.' : 'Two numbers. Your progress, wherever you train.'}</p>
      {!recovery && mode !== 'reset' && <div className="auth-switch" role="group" aria-label="Account access"><button type="button" aria-pressed={!signup} disabled={busy} onClick={() => changeMode('signin')}>Sign in</button><button type="button" aria-pressed={signup} disabled={busy} onClick={() => changeMode('signup')}>Create account</button></div>}
      <form className="editor-form" method="post" onSubmit={submit}>
        {signup && <label htmlFor="auth-name">Your name<input id="auth-name" name="name" autoComplete="name" value={name} onChange={event => { setName(event.target.value); setError(''); }} required maxLength={80} /></label>}
        {!recovery && <label htmlFor="auth-email">Email<input id="auth-email" name="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={email} onChange={event => { setEmail(event.target.value); setError(''); }} required /></label>}
        {(mode !== 'reset' || recovery) && <label htmlFor="auth-password">{recovery ? 'New password' : 'Password'}<div className="password-field"><input key={signup || recovery ? 'new' : 'current'} id="auth-password" name="password" type={visible ? 'text' : 'password'} autoComplete={signup || recovery ? 'new-password' : 'current-password'} value={password} onChange={event => { setPassword(event.target.value); setError(''); }} required minLength={signup || recovery ? 8 : undefined} aria-describedby={signup || recovery ? 'password-help' : undefined} /><button type="button" className="icon-button" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible(previous => !previous)}>{visible ? <EyeOff size={19} /> : <Eye size={19} />}</button></div>{(signup || recovery) && <span className="small muted" id="password-help">At least 8 characters.</span>}</label>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="auth-message" role="status">{message}</p>}
        <button className="primary full-width" type="submit" disabled={busy}>{busy ? 'One moment…' : recovery ? 'Save password' : mode === 'reset' ? 'Send reset link' : signup ? 'Create account' : 'Sign in'}</button>
      </form>
      {!recovery && <button className="text-button auth-help" type="button" disabled={busy} onClick={() => changeMode(mode === 'reset' ? 'signin' : 'reset')}>{mode === 'reset' ? 'Back to sign in' : 'Forgot password?'}</button>}
      {onCancel && <button className="text-button auth-help" type="button" disabled={busy} onClick={onCancel}>Back to current account</button>}
    </section>
    <p className="quiet-footer">Your history is private. Your next session is yours.</p>
  </main>;
}
