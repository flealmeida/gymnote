import { useState, type FormEvent } from 'react';
import { Check, Search } from 'lucide-react';
import { SPLITS } from '../catalog';
import type { CustomSplit, Exercise } from '../domain';
import { validateCustomSplitName } from '../customSplits';
import { Dialog } from './Dialog';
import { ExerciseImage } from './ExerciseImage';

export function CustomSplitDialog({ split, existing, exercises, images, onClose, onSave }: {
  split?: CustomSplit; existing: CustomSplit[]; exercises: Exercise[]; images: Record<string, string>;
  onClose: () => void; onSave: (split: CustomSplit) => Promise<void>;
}) {
  const [id] = useState(() => split?.id ?? crypto.randomUUID());
  const [name, setName] = useState(split?.name ?? '');
  const [selected, setSelected] = useState(() => (split?.exercise_ids ?? []).filter(id => exercises.some(ex => ex.id === id && !ex.archived)));
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const available = exercises.filter(ex => !ex.archived).sort((a, b) => a.split.localeCompare(b.split) || a.order - b.order || a.name.localeCompare(b.name));
  const items = available.filter(ex => (!source || ex.split === source) && ex.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const chosen = new Set(selected);
  function toggle(id: string) { setSelected(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]); }
  async function submit(event: FormEvent) {
    event.preventDefault(); if (busy) return;
    try {
      const validName = validateCustomSplitName(name, SPLITS, existing, split?.id);
      setBusy(true); setError('');
      await onSave({ id, name: validName, exercise_ids: [...new Set(selected)].filter(id => available.some(ex => ex.id === id)), order: split?.order ?? Math.max(-1, ...existing.map(item => item.order)) + 1 });
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save your split. Please try again.'); setBusy(false); }
  }
  return <Dialog titleId="custom-split-title" className="custom-split-dialog" onClose={onClose}>
    <h1 id="custom-split-title">{split ? 'Edit custom split' : 'Create custom split'}</h1>
    <form className="editor-form" onSubmit={submit}>
      <label htmlFor="custom-split-name">Split name<input id="custom-split-name" name="split-name" autoFocus value={name} onChange={event => { setName(event.target.value); setError(''); }} required maxLength={40} placeholder="e.g. Upper body" /></label>
      <div className="custom-split-filters"><label htmlFor="custom-exercise-search"><span className="sr-only">Find an exercise</span><Search size={16} aria-hidden="true" /><input id="custom-exercise-search" name="exercise-search" type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find an exercise…" /></label><label htmlFor="custom-source-split" className="sr-only">Source split</label><select id="custom-source-split" value={source} onChange={event => setSource(event.target.value)}><option value="">All splits</option>{SPLITS.map(item => <option key={item}>{item}</option>)}</select></div>
      <fieldset className="custom-exercise-picker"><legend className="sr-only">Choose exercises for this split</legend>{items.map(exercise => <label key={exercise.id} className={`custom-exercise-option ${chosen.has(exercise.id) ? 'selected' : ''}`}><input type="checkbox" checked={chosen.has(exercise.id)} onChange={() => toggle(exercise.id)} disabled={busy} /><ExerciseImage exercise={exercise} images={images} /><span><strong>{exercise.name}</strong><small>{exercise.split}</small></span><span className="custom-check" aria-hidden="true">{chosen.has(exercise.id) && <Check size={15} />}</span></label>)}{!items.length && <p className="empty-copy muted">No exercises match your search.</p>}</fieldset>
      <p className="muted small" role="status">{selected.length} {selected.length === 1 ? 'exercise' : 'exercises'} selected</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary full-width" type="submit" disabled={busy}>{busy ? 'Saving…' : split ? 'Save changes' : 'Create split'}</button>
    </form>
  </Dialog>;
}
