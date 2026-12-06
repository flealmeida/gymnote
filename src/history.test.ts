import { describe, expect, it } from 'vitest';
import { entryForDate, historyDefaultSplit, historyExercises, logsOnDate, shiftDate, validateLogDate, weekDates } from './history';
import type { Exercise, Log } from './domain';
const exercises: Exercise[] = [
  { id: 'a', name: 'Hip Thrust', split: 'Glutes', order: 0, image_url: '/a.webp', favorite: true },
  { id: 'b', name: 'Abduction', split: 'Glutes', order: 1, image_url: '/b.webp' },
  { id: 'c', name: 'Row', split: 'Pull', order: 0, image_url: '/c.webp' },
  { id: 'd', name: 'Squat', split: 'Glutes', order: 2, image_url: '/d.webp' },
];
const log = (exercise: string, date: string, weight = 50, user = 'local', time = ''): Log => ({ id: `${user}:${exercise}:${date}`, user_id: user, exercise_id: exercise, date, max_kg: weight, reps: 8, updated_at: time });
describe('history browsing and past entries', () => {
  it('defaults to the most recently trained split, excluding other users', () => {
    expect(historyDefaultSplit(exercises, [log('a', '2026-12-03'), log('c', '2026-12-04'), log('a', '2026-12-05', 999, 'other')], 'local')).toBe('Pull');
    expect(historyDefaultSplit(exercises, [], 'local')).toBe('Glutes');
  });
  it('sorts split history by execution date rather than favorites, then keeps unlogged exercises in manual order', () => {
    const logs = [log('a', '2026-12-03'), log('b', '2026-12-04'), log('c', '2026-12-05')];
    expect(historyExercises(exercises, logs, 'local', 'Glutes').map(ex => ex.id)).toEqual(['b', 'a', 'd']);
  });
  it('uses the save time to order exercises on the same day', () => {
    const logs = [log('a', '2026-12-05', 50, 'local', '2026-12-05T10:00:00Z'), log('b', '2026-12-05', 50, 'local', '2026-12-05T11:00:00Z')];
    expect(historyExercises(exercises, logs, 'local', 'Glutes')[0].id).toBe('b');
  });
  it('shows only the chosen day across all splits and never another user', () => {
    expect(logsOnDate([log('a', '2026-12-05'), log('c', '2026-12-05'), log('b', '2026-12-04'), log('d', '2026-12-05', 999, 'other')], 'local', '2026-12-05').map(entry => entry.exercise_id).sort()).toEqual(['a', 'c']);
  });
  it('builds a Monday-to-Sunday week across months and years', () => {
    expect(weekDates('2027-01-01')).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(shiftDate('2026-03-29', 1)).toBe('2026-03-30');
    expect(shiftDate('2026-01-01', -1)).toBe('2025-12-31');
  });
  it('finds the selected past entry and its strictly earlier reference session', () => {
    const logs = [log('a', '2026-12-05', 90), log('a', '2026-12-03', 80), log('a', '2026-12-01', 75)];
    const state = entryForDate(logs, 'a', 'local', '2026-12-03');
    expect(state.current?.max_kg).toBe(80);
    expect(state.previous?.max_kg).toBe(75);
    expect(entryForDate(logs, 'a', 'local', '2026-12-02').previous?.max_kg).toBe(75);
    expect(entryForDate(logs, 'a', 'local', '2026-11-30').previous).toBeUndefined();
  });
  it('accepts today and real past dates, including leap days', () => {
    expect(validateLogDate('2026-12-05', '2026-12-05')).toBe('2026-12-05');
    expect(validateLogDate('2024-02-29', '2026-12-05')).toBe('2024-02-29');
  });
  it.each(['', '2026-12-06', '2026-02-29', '2026-13-01', '05/12/2026'])('rejects invalid or future date %s', date => {
    expect(() => validateLogDate(date, '2026-12-05')).toThrow();
  });
});
