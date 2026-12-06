import { describe, expect, it } from 'vitest';
import { localDate, daysAgo, parseLogValues, upsertLog, previousLog, exerciseHistory, formatExerciseName, latestLog, workoutExercises, type Exercise, type Log } from './domain';
const entry = (date: string, kg: number, user = 'local'): Log => ({ id: `${user}:a:${date}`, user_id: user, exercise_id: 'a', date, max_kg: kg, reps: 8 });
describe('fast daily logging', () => {
  it('puts favorites first within their split and keeps the manual order in each group', () => {
    const make = (id: string, order: number, favorite = false, split: Exercise['split'] = 'Glutes'): Exercise => ({ id, order, favorite, split, name: id, image_url: '/image.webp' });
    const exercises = [make('regular', 0), make('favorite-later', 3, true), make('favorite-first', 1, true), make('other-split', 0, true, 'Pull'), make('regular-later', 4)];
    expect(workoutExercises(exercises, 'Glutes').map(ex => ex.id)).toEqual(['favorite-first', 'favorite-later', 'regular', 'regular-later']);
    expect(workoutExercises(exercises.map(ex => ex.id === 'favorite-first' ? { ...ex, favorite: false } : ex), 'Glutes').map(ex => ex.id)).toEqual(['favorite-later', 'regular', 'favorite-first', 'regular-later']);
    expect(exercises[0].id).toBe('regular');
  });
  it('puts recently executed exercises before unlogged favorites and the remaining exercises', () => {
    const make = (id: string, order: number, favorite = false): Exercise => ({ id, order, favorite, split: 'Glutes', name: id, image_url: '/image.webp' });
    const items = [make('regular', 0), make('favorite', 1, true), make('older', 2, true), make('recent', 3), make('other-user', 4)];
    const logs = [entry('2026-12-03', 80), { ...entry('2026-12-04', 90), exercise_id: 'recent' }, { ...entry('2026-12-02', 70), exercise_id: 'older' }, { ...entry('2026-12-05', 999, 'other'), exercise_id: 'other-user' }];
    expect(workoutExercises(items, 'Glutes', logs, 'local').map(ex => ex.id)).toEqual(['recent', 'older', 'favorite', 'regular', 'other-user']);
  });
  it('uses the device calendar rather than UTC', () => {
    const date = new Date(2026, 11, 5, 0, 5);
    expect(localDate(date)).toBe('2026-12-05');
    expect(daysAgo('2026-12-04', date)).toBe('Yesterday');
    expect(daysAgo('2026-12-05', date)).toBe('Today');
  });
  it('compares calendar days across a DST boundary', () => {
    expect(daysAgo('2026-03-28', new Date(2026, 2, 30, 0, 1))).toBe('2 days ago');
  });
  it('accepts zero and decimal weight, including decimal commas', () => {
    expect(parseLogValues('0', '8')).toEqual({ max_kg: 0, reps: 8 });
    expect(parseLogValues('22,5', '12')).toEqual({ max_kg: 22.5, reps: 12 });
  });
  it.each([['', '8'], ['-5', '8'], ['5', '0'], ['5', '1.5'], ['Infinity', '8'], ['5abc', '8'], ['5', ''], ['1e2', '8']])('rejects invalid input %s / %s', (kg, reps) => {
    expect(() => parseLogValues(kg, reps)).toThrow();
  });
  it('updates today without a duplicate or changing another user', () => {
    const saved = upsertLog([entry('2026-12-05', 85), entry('2026-12-05', 40, 'other')], entry('2026-12-05', 90));
    expect(saved).toHaveLength(2);
    expect(saved.find(x => x.user_id === 'local')?.max_kg).toBe(90);
    expect(saved.find(x => x.user_id === 'other')?.max_kg).toBe(40);
  });
  it('keeps the previous session separate from today and other users', () => {
    const logs = [entry('2026-12-05', 90), entry('2026-11-21', 85), entry('2026-12-04', 200, 'other')];
    expect(previousLog(logs, 'a', 'local', '2026-12-05')?.max_kg).toBe(85);
  });
  it('picks the most recently saved exercise when two splits were logged on the same day', () => {
    const first = { ...entry('2026-12-05', 90), updated_at: '2026-12-05T10:00:00Z' };
    const second = { ...entry('2026-12-05', 40), exercise_id: 'b', updated_at: '2026-12-05T11:00:00Z' };
    expect(latestLog([first, second])?.exercise_id).toBe('b');
    expect(latestLog([second, first])?.exercise_id).toBe('b');
    expect(latestLog([])).toBeUndefined();
  });
  it('calculates best, recorded sessions, and chronological deltas', () => {
    const history = exerciseHistory([entry('2026-12-05', 90), entry('2026-11-21', 85), entry('2026-11-14', 85), entry('2026-12-01', 999, 'other')], 'a', 'local');
    expect(history.best).toBe(90);
    expect(history.entries.map(x => x.delta)).toEqual([5, 0, null]);
    expect(history.entries).toHaveLength(3);
    expect(exerciseHistory([], 'a', 'local')).toEqual({ best: null, entries: [] });
  });
  it('cleans file names without losing exercise variations', () => {
    expect(formatExerciseName('36111101-Lever-Seated-Hip-Abduction-female_Hips_small.webp')).toBe('Lever Seated Hip Abduction');
    expect(formatExerciseName('20711101-Single-Leg_Hip-Thrusts_Hips_small.webp')).toBe('Single Leg Hip Thrusts');
    expect(formatExerciseName('63921201-Cable-Lateral-Pulldown-with-Mag-Grip_Back__GREEN.webp')).toBe('Cable Lateral Pulldown with Mag Grip');
  });
});
