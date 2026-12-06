import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type KeyboardEvent } from 'react';
import { displayDate, type Exercise, type Log } from '../domain';
import { createLongPress } from '../longPress';
import { Dialog } from './Dialog';

export function useEntryPress(onOpen: () => void) {
  const callback = useRef(onOpen); callback.current = onOpen;
  const gesture = useMemo(() => createLongPress(() => callback.current()), []);
  useEffect(() => {
    window.addEventListener('blur', gesture.cancel);
    window.addEventListener('scroll', gesture.cancel, true);
    return () => { gesture.cancel(); window.removeEventListener('blur', gesture.cancel); window.removeEventListener('scroll', gesture.cancel, true); };
  }, [gesture]);
  return {
    onPointerDown(event: PointerEvent) { if (event.button === 0) gesture.start(event.clientX, event.clientY); },
    onPointerMove(event: PointerEvent) { gesture.move(event.clientX, event.clientY); },
    onPointerUp() { gesture.end(); },
    onPointerCancel() { gesture.cancel(); },
    onPointerLeave() { gesture.cancel(); },
    onLostPointerCapture() { gesture.cancel(); },
    onContextMenu(event: MouseEvent) { event.preventDefault(); gesture.cancel(); onOpen(); },
    onClickCapture(event: MouseEvent) { if (gesture.consumeClick()) { event.preventDefault(); event.stopPropagation(); } },
    onKeyDown(event: KeyboardEvent) { if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) { event.preventDefault(); gesture.cancel(); onOpen(); } },
  };
}
export function EntryMoreButton({ label, onOpen }: { label: string; onOpen: () => void }) {
  return <button type="button" className="icon-button entry-more" aria-label={`Entry actions for ${label}`} aria-haspopup="dialog" onPointerDown={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); onOpen(); }}><MoreHorizontal size={19} /></button>;
}
export function EntryActions({ exercise, log, onClose, onEdit, onDelete }: {
  exercise: Exercise; log: Log; onClose: () => void; onEdit: () => void; onDelete: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const safeAction = useRef<HTMLButtonElement>(null);
  useEffect(() => { safeAction.current?.focus(); }, [confirming]);
  async function remove() {
    setBusy(true); setError('');
    try { await onDelete(); }
    catch { setError('Could not delete the entry. Please try again.'); setBusy(false); }
  }
  return <Dialog titleId="entry-actions-title" onClose={onClose} className="entry-actions-dialog">
    <p className="muted small">{displayDate(log.date, true)} · {log.max_kg} kg × {log.reps}</p>
    <h1 id="entry-actions-title">{confirming ? 'Delete this entry?' : exercise.name}</h1>
    {confirming ? <><p className="muted entry-delete-copy">Remove this session from {exercise.name}?</p><div className="entry-action-buttons"><button ref={safeAction} type="button" className="secondary" disabled={busy} onClick={() => setConfirming(false)}>Cancel</button><button type="button" className="primary" disabled={busy} onClick={remove}><Trash2 size={17} />{busy ? 'Deleting…' : 'Delete'}</button></div></> : <div className="entry-action-buttons"><button ref={safeAction} type="button" className="secondary" onClick={onEdit}><Pencil size={17} /> Edit</button><button type="button" className="secondary" onClick={() => setConfirming(true)}><Trash2 size={17} /> Delete</button></div>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </Dialog>;
}
