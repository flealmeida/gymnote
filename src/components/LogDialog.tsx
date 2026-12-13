import { useState, type FormEvent } from 'react';
import { ChevronRight } from 'lucide-react';
import { displayDate, localDate, parseLogValues, type Exercise, type Log, type Profile } from '../domain';
import { entryForDate, shiftDate, validateLogDate } from '../history';
import { Dialog } from './Dialog';
import { ExerciseImage } from './ExerciseImage';

export interface LogDraft { kg: string; reps: string }
export function LogDialog({ exercise, logs, profile, images, onClose, onSave, onHistory, allowDate = false, initialDate, dateReadOnly = false, initialDraft }: {
  exercise: Exercise; logs: Log[]; profile: Profile; images: Record<string, string>;
  onClose: () => void; onSave: (log: Log) => Promise<void>; onHistory: (draft: LogDraft & { date: string }) => void;
  initialDraft?: LogDraft;
  allowDate?: boolean;
  initialDate?: string; dateReadOnly?: boolean;
}) {
  const today = localDate();
  const [selectedDate, setSelectedDate] = useState(initialDate ?? (allowDate ? shiftDate(today, -1) : today));
  const { current, previous } = entryForDate(logs, exercise.id, profile.id, selectedDate);
  const [kg, setKg] = useState(initialDraft?.kg ?? (current ? String(current.max_kg) : ''));
  const [reps, setReps] = useState(initialDraft?.reps ?? (current ? String(current.reps) : ''));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  function changeDate(date: string) {
    setSelectedDate(date); setError('');
    const existing = entryForDate(logs, exercise.id, profile.id, date).current;
    setKg(existing ? String(existing.max_kg) : '');
    setReps(existing ? String(existing.reps) : '');
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    try {
      const values = parseLogValues(kg, reps);
      const date = allowDate ? validateLogDate(selectedDate) : localDate();
      setSaving(true); setError('');
      // Recompute the calendar date on Save, even if the dialog was opened before midnight.
      await onSave({ id: `${profile.id}:${exercise.id}:${date}`, user_id: profile.id, exercise_id: exercise.id, date, ...values });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save. Your values are still here. Please try again.');
      setSaving(false);
    }
  }
  return <Dialog titleId="log-title" onClose={onClose} className="log-dialog">
    <div className="log-heading"><ExerciseImage exercise={exercise} images={images} eager /><div><p className="muted small">{allowDate ? (current ? 'Edit entry' : 'Add an entry') : current ? "Edit today's entry" : 'Log for today'}</p><h1 id="log-title">{exercise.name}</h1></div></div>
    <div className="reference-box"><p>{previous ? `Last time · ${displayDate(previous.date, true)}` : 'Your first entry'}</p><strong>{previous ? `${previous.max_kg} kg × ${previous.reps}` : 'Start from here.'}</strong>{!previous && <span className="small muted">Just your max weight and reps.</span>}</div>
    <form onSubmit={submit} noValidate>
      {allowDate && <div className="log-date-field"><label htmlFor="log-date">Date<input id="log-date" type="date" value={selectedDate} max={today} readOnly={dateReadOnly} onChange={event => changeDate(event.target.value)} required aria-describedby={current ? 'existing-date-entry' : undefined} /></label>{current && <p id="existing-date-entry" className="muted small">An entry exists for this date. Saving updates it.</p>}</div>}
      <div className="log-inputs">
        <label htmlFor="max-kg">Max (kg)<input autoFocus id="max-kg" inputMode="decimal" type="text" value={kg} onChange={event => setKg(event.target.value)} onFocus={event => event.target.select()} autoComplete="off" required aria-describedby={error ? 'log-error' : undefined} /></label>
        <label htmlFor="reps">Reps<input id="reps" inputMode="numeric" type="text" value={reps} onChange={event => setReps(event.target.value)} onFocus={event => event.target.select()} autoComplete="off" required aria-describedby={error ? 'log-error' : undefined} /></label>
      </div>
      {error && <p className="form-error" role="alert" id="log-error">{error}</p>}
      <button className="primary save-button" disabled={saving} type="submit">{saving ? 'Saving…' : 'Save'}</button>
    </form>
    <button className="text-button history-link" type="button" disabled={saving} onClick={() => onHistory({ date: selectedDate, kg, reps })}>View history <ChevronRight size={17} /></button>
  </Dialog>;
}
