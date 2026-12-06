import { useState, type FormEvent } from 'react';
import { Cloud, LogOut } from 'lucide-react';
import type { Profile } from '../domain';
import { Dialog } from './Dialog';
export function ProfileDialog({ profile, onClose, onSave, onSignOut, onImport }: { profile: Profile; onClose: () => void; onSave: (profile: Profile) => Promise<void>; onSignOut: () => Promise<void>; onImport?: () => Promise<void> }) {
  const [name, setName] = useState(profile.name);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function action(run: () => Promise<void>) {
    setBusy(true); setError('');
    try { await run(); }
    catch { setError('Could not complete this action. Check your connection and try again.'); }
    finally { setBusy(false); }
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!name.trim()) { setError('Enter your name.'); return; }
    setBusy(true);
    try { await onSave({ ...profile, name: name.trim() }); }
    catch { setError('Could not save your profile. Please try again.'); setBusy(false); }
  }
  return <Dialog titleId="profile-title" onClose={onClose}>
    <p className="muted small">Gym Note</p><h1 id="profile-title">Your space.</h1>
    <p className="muted account-email">{profile.email}</p>
    <form className="editor-form" onSubmit={submit}><label htmlFor="profile-name">Your name<input id="profile-name" autoFocus autoComplete="name" value={name} onChange={event => setName(event.target.value)} required maxLength={80} /></label><button className="primary full-width" disabled={busy}>{busy ? 'One moment…' : 'Save name'}</button></form>
    <div className="account-info"><Cloud size={19} /><div><strong>Private & synced</strong><p>Your history and favorites belong to your account, on every device.</p></div></div>
    {onImport && <div className="account-import"><p className="muted small">Bring this browser’s previous history and favorites into this account. Existing account entries are kept.</p><button className="text-button full-width" type="button" disabled={busy} onClick={() => action(onImport)}>Import my device history</button></div>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="text-button full-width" type="button" disabled={busy} onClick={() => action(onSignOut)}><LogOut size={17} /> Sign out</button>
  </Dialog>;
}
