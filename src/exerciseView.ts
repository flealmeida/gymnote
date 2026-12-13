export type ExerciseView = 'grid' | 'list';
type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>;
const key = (userId: string) => `gym-note-exercise-view:${userId}`;

export function readExerciseView(userId: string, storage?: PreferenceStorage): ExerciseView {
  try { return (storage ?? window.localStorage).getItem(key(userId)) === 'list' ? 'list' : 'grid'; }
  catch { return 'grid'; }
}
export function saveExerciseView(userId: string, view: ExerciseView, storage?: PreferenceStorage): void {
  try { (storage ?? window.localStorage).setItem(key(userId), view); }
  catch { /* The selected view still works when browser storage is unavailable. */ }
}
