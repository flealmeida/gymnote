import { useState } from 'react';
import { Dialog } from './Dialog';

export function ImportHistoryDialog({ email, onImport, onClose }: { email: string; onImport: () => Promise<void>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function importHistory() {
    setBusy(true); setError('');
    try { await onImport(); onClose(); }
    catch { setError('Could not import. Check your connection and try again.'); setBusy(false); }
  }
  return <Dialog titleId="import-history-title" onClose={onClose}>
    <h1 id="import-history-title">Import device history</h1>
    <p className="muted auth-intro">Bring this browser’s previous entries and favorites into {email}. Existing account entries are kept.</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="editor-form"><button className="primary full-width" type="button" disabled={busy} onClick={importHistory}>{busy ? 'Importing…' : 'Import my device history'}</button><button className="text-button full-width" type="button" disabled={busy} onClick={onClose}>Cancel</button></div>
  </Dialog>;
}
