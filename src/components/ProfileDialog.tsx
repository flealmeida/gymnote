import { useState, type FormEvent } from 'react';
import { HardDrive, ShieldCheck } from 'lucide-react';
import type { Profile } from '../domain';
import { Dialog } from './Dialog';
export function ProfileDialog({ profile, onClose, onSave }: { profile: Profile; onClose: () => void; onSave: (profile: Profile) => Promise<void> }) {
  const [name, setName] = useState(profile.name);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!name.trim()) { setError('Enter your name.'); return; }
    setBusy(true);
    try { await onSave({ ...profile, name: name.trim() }); }
    catch { setError('Could not save your profile. Please try again.'); setBusy(false); }
  }
  return <Dialog titleId="profile-title" onClose={onClose}>
    <p className="muted small">Gym Note</p><h1 id="profile-title">Your space.</h1>
    <form className="editor-form" onSubmit={submit}><label htmlFor="profile-name">Your name<input id="profile-name" autoFocus autoComplete="name" value={name} onChange={event => setName(event.target.value)} required maxLength={80} /></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="primary full-width" disabled={busy}>{busy ? 'Saving…' : 'Save name'}</button></form>
    <div className="account-info"><HardDrive size={19} /><div><strong>Saved on this device</strong><p>Your entries stay in this browser. Keep its data to keep your history.</p></div></div>
    <div className="account-info"><ShieldCheck size={19} /><div><strong>Local prototype</strong><p>Account login and syncing across devices will arrive with Supabase.</p></div></div>
  </Dialog>;
}
