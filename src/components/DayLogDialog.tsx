import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { displayDate, workoutExercises, type Exercise, type Log, type Split } from '../domain';
import { SPLITS } from '../catalog';
import { entryForDate } from '../history';
import { Dialog } from './Dialog';
import { ExerciseImage } from './ExerciseImage';

export function DayLogDialog({ date, split, exercises, logs, user, images, onClose, onSplit, onExercise }: {
  date: string; split: Split | null; exercises: Exercise[]; logs: Log[]; user: string; images: Record<string, string>;
  onClose: () => void; onSplit: (split: Split | null) => void; onExercise: (exercise: Exercise) => void;
}) {
  return <Dialog titleId="day-log-title" onClose={onClose} className="day-log-dialog">
    <p className="muted small">Log for {displayDate(date, true)}</p>
    {split && <button className="back-link" type="button" onClick={() => onSplit(null)}><ChevronLeft size={17} /> Splits</button>}
    <h1 id="day-log-title">{split ?? 'Pick your split.'}</h1>
    {split ? <div className="day-exercise-list">{workoutExercises(exercises, split, logs, user).map(exercise => {
      const entry = entryForDate(logs, exercise.id, user, date).current;
      return <button type="button" className={`day-exercise-choice ${entry ? 'has-entry' : ''}`} key={exercise.id} onClick={() => onExercise(exercise)}><ExerciseImage exercise={exercise} images={images} /><span><strong>{exercise.name}</strong><small>{entry ? <><Check size={12} /> {entry.max_kg} kg × {entry.reps}</> : 'Tap to log'}</small></span><ChevronRight size={17} /></button>;
    })}{!exercises.some(ex => !ex.archived && ex.split === split) && <p className="muted empty-copy">No exercises in this split yet.</p>}</div> : <div className="day-split-list">{SPLITS.map(name => <button type="button" className="glass day-split-choice" key={name} onClick={() => onSplit(name)}><strong>{name}</strong><span>{exercises.filter(ex => !ex.archived && ex.split === name).length} exercises <ChevronRight size={16} /></span></button>)}</div>}
  </Dialog>;
}
