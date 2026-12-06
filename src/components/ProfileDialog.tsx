import { useState, type FormEvent } from 'react';
import { KeyRound, LogOut, Pencil, UserPlus } from 'lucide-react';
import type { Profile } from '../domain';
import { Dialog } from './Dialog';
import { AccountSwitcher, type AccountOption } from './AccountSwitcher';
export function ProfileDialog({ profile, onClose, onSave, onSignOut, accounts, activeSlot, onSwitch, onAddAccount, onChangePassword }: {
  profile: Profile; onClose: () => void; onSave: (profile: Profile) => Promise<void>; onSignOut: () => Promise<void>;
  accounts: AccountOption[]; activeSlot: string; onSwitch: (slot: string) => void; onAddAccount: () => void;
  onChangePassword: (currentPassword: string, password: string) => Promise<void>;
}) {
  const [name, setName] = useState(profile.name);
  const [editing, setEditing] = useState<'name' | 'password' | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function action(run: () => Promise<void>) {
    setBusy(true); setError('');
    try { await run(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not complete this action. Check your connection and try again.'); }
    finally { setBusy(false); }
  }
  function edit(value: typeof editing) { setEditing(value); setError(''); setMessage(''); setCurrentPassword(''); setPassword(''); setShowPasswords(false); }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (editing === 'name') {
      if (!name.trim()) { setError('Enter your name.'); return; }
      await action(() => onSave({ ...profile, name: name.trim() }));
    } else await action(async () => {
      await onChangePassword(currentPassword, password);
      setCurrentPassword(''); setPassword(''); setEditing(null); setMessage('Password updated.');
    });
  }
  return <Dialog titleId="profile-title" onClose={onClose} className="profile-dialog">
    <AccountSwitcher accounts={accounts} activeSlot={activeSlot} onSwitch={onSwitch} compact />
    <h1 id="profile-title" className="profile-email">{profile.email}</h1>
    <div className="profile-actions">
      <button className="profile-action" type="button" disabled={busy} aria-expanded={editing === 'name'} aria-controls="profile-editor" onClick={() => edit(editing === 'name' ? null : 'name')}><Pencil size={18} />Edit name</button>
      <button className="profile-action" type="button" disabled={busy} aria-expanded={editing === 'password'} aria-controls="profile-editor" onClick={() => edit(editing === 'password' ? null : 'password')}><KeyRound size={18} />Change password</button>
      {editing && <form key={editing} id="profile-editor" className="editor-form profile-editor" method="post" onSubmit={submit}>
        {editing === 'name' ? <label htmlFor="profile-name">Your name<input id="profile-name" name="name" autoFocus autoComplete="name" value={name} onChange={event => { setName(event.target.value); setError(''); }} required maxLength={80} /></label> : <>
          <label htmlFor="current-password">Current password<input id="current-password" name="current-password" autoFocus type={showPasswords ? 'text' : 'password'} autoComplete="current-password" value={currentPassword} onChange={event => { setCurrentPassword(event.target.value); setError(''); }} required /></label>
          <label htmlFor="new-password">New password<input id="new-password" name="new-password" type={showPasswords ? 'text' : 'password'} autoComplete="new-password" value={password} onChange={event => { setPassword(event.target.value); setError(''); }} minLength={8} required aria-describedby="new-password-help" /><span id="new-password-help" className="small muted">At least 8 characters.</span></label>
          <label className="show-passwords"><input type="checkbox" checked={showPasswords} onChange={event => setShowPasswords(event.target.checked)} />Show passwords</label>
        </>}
        <button className="primary full-width" type="submit" disabled={busy}>{busy ? 'Saving…' : editing === 'name' ? 'Save name' : 'Save password'}</button>
      </form>}
      <button className="profile-action" type="button" disabled={busy} onClick={onAddAccount}><UserPlus size={18} />Open another account</button>
      <button className="profile-action" type="button" disabled={busy} onClick={() => action(onSignOut)}><LogOut size={18} />Sign out</button>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="auth-message" role="status">{message}</p>}
  </Dialog>;
}
