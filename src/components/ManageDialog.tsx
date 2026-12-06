import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ImagePlus, Pencil, Plus } from 'lucide-react';
import { sortedExercises, type Exercise, type Split } from '../domain';
import { SPLITS } from '../catalog';
import { Dialog } from './Dialog';
import { ExerciseImage } from './ExerciseImage';

export function ManageDialog({ split, exercises, images, onClose, onSave, onReorder }: {
  split: Split; exercises: Exercise[]; images: Record<string, string>; onClose: () => void;
  onSave: (exercise: Exercise, image?: Blob) => Promise<void>; onReorder: (items: Exercise[]) => Promise<void>;
}) {
  const [editing, setEditing] = useState<Exercise | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const items = sortedExercises(exercises, split);
  async function move(index: number, direction: number) {
    setBusy(true); setError('');
    const reordered = [...items];
    [reordered[index], reordered[index + direction]] = [reordered[index + direction], reordered[index]];
    try { await onReorder(reordered.map((ex, i) => ({ ...ex, order: i }))); }
    catch { setError('Could not save the order. Please try again.'); }
    finally { setBusy(false); }
  }
  return <Dialog titleId="manage-title" onClose={onClose} className="manage-dialog">
    {(editing || adding) ? <ExerciseEditor key={editing?.id ?? 'new'} exercise={editing} split={split} images={images} order={items.length ? Math.max(...items.map(ex => ex.order)) + 1 : 0} onBack={() => { setEditing(null); setAdding(false); }} onSave={async (ex, image) => { await onSave(ex, image); setEditing(null); setAdding(false); }} /> : <>
      <p className="muted small">{split}</p><h1 id="manage-title">Your exercises</h1><p className="muted manage-intro">Make this space yours. Add, edit or move an exercise.</p>
      <button className="primary full-width" onClick={() => setAdding(true)}><Plus size={19} /> Add exercise</button>
      {error && <p className="form-error" role="alert">{error}</p>}
      <ul className="manage-list">{items.map((ex, index) => <li key={ex.id}><ExerciseImage exercise={ex} images={images} /><button className="exercise-edit" onClick={() => setEditing(ex)} aria-label={`Edit ${ex.name}`}><span>{ex.name}</span><Pencil size={14} /></button><div className="move-controls"><button className="icon-button" disabled={busy || index === 0} aria-label={`Move ${ex.name} up`} onClick={() => move(index, -1)}><ArrowUp size={17} /></button><button className="icon-button" disabled={busy || index === items.length - 1} aria-label={`Move ${ex.name} down`} onClick={() => move(index, 1)}><ArrowDown size={17} /></button></div></li>)}</ul>
      {!items.length && <p className="muted empty-copy">No exercises here yet. Add the ones you use.</p>}
    </>}
  </Dialog>;
}

function ExerciseEditor({ exercise, split, images, order, onBack, onSave }: {
  exercise: Exercise | null; split: Split; images: Record<string, string>; order: number;
  onBack: () => void; onSave: (exercise: Exercise, image?: Blob) => Promise<void>;
}) {
  const [name, setName] = useState(exercise?.name ?? '');
  const [selectedSplit, setSelectedSplit] = useState<Split>(exercise?.split ?? split);
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError('');
    if (!name.trim()) { setError('Give your exercise a name.'); return; }
    if (!exercise && !file) { setError('Choose an exercise image.'); return; }
    if (file && (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024)) { setError('Choose a JPG, PNG or WebP image under 12 MB.'); return; }
    setBusy(true);
    try {
      if (file) {
        const image = new Image(); image.src = preview; await image.decode();
      }
      const id = exercise?.id ?? crypto.randomUUID();
      await onSave({ ...exercise, id, name: name.trim(), split: selectedSplit, order: exercise?.order ?? order, image_url: file ? `upload:${id}` : exercise!.image_url }, file);
    } catch { setError('Could not save this exercise. Check the image and try again.'); setBusy(false); }
  }
  return <>
    <button className="back-link" onClick={onBack}><ChevronLeft size={17} /> Exercises</button><h1 id="manage-title">{exercise ? 'Edit exercise' : 'Add exercise'}</h1>
    <form className="editor-form" onSubmit={submit}>
      <label className="upload-zone" htmlFor="exercise-image">{preview ? <img src={preview} alt="New exercise preview" /> : exercise ? <ExerciseImage exercise={exercise} images={images} eager /> : <ImagePlus size={32} strokeWidth={1.3} />}<span>{file ? 'Change image' : exercise ? 'Replace image' : 'Choose an image'}</span><small>JPG, PNG or WebP · up to 12 MB</small></label>
      <input id="exercise-image" className="file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={event => setFile(event.target.files?.[0])} />
      <label htmlFor="exercise-name">Exercise name<input autoFocus id="exercise-name" value={name} onChange={event => setName(event.target.value)} maxLength={100} required placeholder="e.g. Cable Crunch" /></label>
      <label htmlFor="exercise-split">Split<select id="exercise-split" value={selectedSplit} onChange={event => setSelectedSplit(event.target.value as Split)}>{SPLITS.map(item => <option key={item}>{item}</option>)}</select></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary full-width" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save exercise'}</button>
    </form>
  </>;
}
