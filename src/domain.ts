export type Split = string;
export interface Profile { id: string; name: string; email: string }
export interface Exercise { id: string; split: Split; name: string; image_url: string; image_path?: string; order: number; favorite?: boolean; source_id?: string; source_split?: string; archived?: boolean }
export interface Log { id: string; user_id: string; exercise_id: string; date: string; max_kg: number; reps: number; updated_at?: string }
export interface CustomSplit { id: string; name: string; exercise_ids: string[]; order: number }
export interface Snapshot { profile: Profile; exercises: Exercise[]; logs: Log[]; images: Record<string, Blob>; customSplits?: CustomSplit[] }

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function calendarDay(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
}
export function daysAgo(date: string, now = new Date()): string {
  const days = Math.max(0, calendarDay(localDate(now)) - calendarDay(date));
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
}
export function displayDate(date: string, year = false): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) });
}
export function parseLogValues(weight: string, repetitions: string): Pick<Log, 'max_kg' | 'reps'> {
  const kg = weight.trim().replace(',', '.');
  const reps = repetitions.trim();
  if (!/^\d+(?:\.\d+)?$/.test(kg) || !Number.isFinite(Number(kg))) throw new Error('Enter a weight of 0 kg or more.');
  if (!/^\d+$/.test(reps) || !Number.isSafeInteger(Number(reps)) || Number(reps) < 1) throw new Error('Enter a whole number of reps, at least 1.');
  return { max_kg: Number(kg), reps: Number(reps) };
}
export function logKey(log: Pick<Log, 'user_id' | 'exercise_id' | 'date'>): string {
  return `${log.user_id}:${log.exercise_id}:${log.date}`;
}
export function upsertLog(logs: Log[], next: Log): Log[] {
  return [...logs.filter(log => logKey(log) !== logKey(next)), { ...next, id: logKey(next) }];
}
export function previousLog(logs: Log[], exercise: string, user: string, before: string): Log | undefined {
  return logs.filter(log => log.exercise_id === exercise && log.user_id === user && log.date < before).sort((a, b) => b.date.localeCompare(a.date))[0];
}
export function latestLog(logs: Log[]): Log | undefined {
  return [...logs].sort((a, b) => b.date.localeCompare(a.date) || (b.updated_at ?? '').localeCompare(a.updated_at ?? ''))[0];
}
export function exerciseHistory(logs: Log[], exercise: string, user: string) {
  const ordered = logs.filter(log => log.exercise_id === exercise && log.user_id === user).sort((a, b) => b.date.localeCompare(a.date));
  return {
    best: ordered.length ? Math.max(...ordered.map(log => log.max_kg)) : null,
    entries: ordered.map((log, i) => ({ ...log, delta: i === ordered.length - 1 ? null : Number((log.max_kg - ordered[i + 1].max_kg).toFixed(3)) })),
  };
}
export function formatExerciseName(filename: string): string {
  return filename.replace(/\.webp$/i, '').replace(/^\d+-/, '')
    .replace(/_(?:Upper-Arms|Forearms|Hips|Thighs|Calf|Calves|Back|Waist|Chest|Shoulders?|shoulder)(?:_|-).*/i, '')
    .replace(/_(?:Hips|Back|Waist|Chest|Shoulders?|Thighs|Upper-Arms|Forearms|Calf|Calves)$/i, '')
    .replace(/-(?:female|male)(?=-|_|$)/gi, '').replace(/-version-\d+/gi, '')
    .replace(/[-_]/g, ' ').replace(/\bDumbell\b/g, 'Dumbbell').replace(/\s+/g, ' ').trim();
}
export function sortedExercises(exercises: Exercise[], split: Split, customSplits: CustomSplit[] = []): Exercise[] {
  if (split.startsWith('custom:')) {
    const ids = customSplits.find(item => `custom:${item.id}` === split)?.exercise_ids ?? [];
    const byId = new Map(exercises.filter(ex => !ex.archived).map(ex => [ex.id, ex]));
    return [...new Set(ids)].flatMap(id => byId.has(id) ? [byId.get(id)!] : []);
  }
  return exercises.filter(ex => !ex.archived && ex.split === split).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}
export function workoutExercises(exercises: Exercise[], split: Split, logs: Log[] = [], user = 'local', customSplits: CustomSplit[] = []): Exercise[] {
  const recent = new Map<string, Log>();
  for (const log of logs) {
    if (log.user_id !== user) continue;
    const previous = recent.get(log.exercise_id);
    recent.set(log.exercise_id, latestLog(previous ? [previous, log] : [log])!);
  }
  return sortedExercises(exercises, split, customSplits).sort((a, b) => {
    const left = recent.get(a.id); const right = recent.get(b.id);
    if (left && right) return right.date.localeCompare(left.date) || (right.updated_at ?? '').localeCompare(left.updated_at ?? '');
    if (left || right) return left ? -1 : 1;
    return Number(Boolean(b.favorite)) - Number(Boolean(a.favorite));
  });
}
