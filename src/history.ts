import { latestLog, localDate, previousLog, sortedExercises, type Exercise, type Log, type Split, type CustomSplit } from './domain';

export function historyDefaultSplit(exercises: Exercise[], logs: Log[], user: string): Split {
  const active = exercises.filter(ex => !ex.archived);
  const recent = latestLog(logs.filter(log => log.user_id === user && active.some(ex => ex.id === log.exercise_id)));
  return active.find(ex => ex.id === recent?.exercise_id)?.split ?? active[0]?.split ?? '';
}
export function historyExercises(exercises: Exercise[], logs: Log[], user: string, split: Split, customSplits: CustomSplit[] = []): Exercise[] {
  const latest = new Map<string, Log>();
  for (const log of logs) {
    if (log.user_id !== user) continue;
    const previous = latest.get(log.exercise_id);
    latest.set(log.exercise_id, latestLog(previous ? [previous, log] : [log])!);
  }
  return sortedExercises(exercises, split, customSplits).sort((a, b) => {
    const left = latest.get(a.id); const right = latest.get(b.id);
    if (!left) return right ? 1 : 0;
    if (!right) return -1;
    return right.date.localeCompare(left.date) || (right.updated_at ?? '').localeCompare(left.updated_at ?? '');
  });
}
export function logsOnDate(logs: Log[], user: string, date: string): Log[] {
  return logs.filter(log => log.user_id === user && log.date === date).sort((a, b) => (b.updated_at ?? '').localeCompare(a.updated_at ?? ''));
}
export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00`);
  value.setDate(value.getDate() + days);
  return localDate(value);
}
export function weekDates(date: string): string[] {
  const day = new Date(`${date}T12:00:00`).getDay();
  const monday = shiftDate(date, -((day + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => shiftDate(monday, index));
}
export function entryForDate(logs: Log[], exercise: string, user: string, date: string) {
  const current = logs.find(log => log.exercise_id === exercise && log.user_id === user && log.date === date);
  const previous = previousLog(logs, exercise, user, date);
  return { current, previous };
}
export function validateLogDate(date: string, today = localDate()): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || localDate(new Date(`${date}T12:00:00`)) !== date) throw new Error('Choose a valid date.');
  if (date > today) throw new Error('Choose today or an earlier date.');
  return date;
}
