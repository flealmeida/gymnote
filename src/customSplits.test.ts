import { describe, expect, it } from 'vitest';
import { customSplitKey, splitOptions, validateCustomSplitName } from './customSplits';
import { sortedExercises, workoutExercises, type Exercise } from './domain';

const exercises: Exercise[] = [
  { id: 'a', name: 'Press', split: 'Chest', image_url: '/a.webp', order: 0 },
  { id: 'b', name: 'Row', split: 'Back', image_url: '/b.webp', order: 0, favorite: true },
  { id: 'c', name: 'Old row', split: 'Back', image_url: '/c.webp', order: 1, archived: true },
];
const custom = { id: 'mix', name: 'Upper body', exercise_ids: ['b', 'a', 'c'], order: 0 };

describe('custom split membership', () => {
  it('shows built-in splits first and personal splits after them', () => {
    expect(splitOptions(['Chest', 'Back'], [custom]).map(split => [split.key, split.name])).toEqual([['Chest', 'Chest'], ['Back', 'Back'], ['custom:mix', 'Upper body']]);
  });
  it('reuses the original exercise identity, omits archived entries and leaves source splits unchanged', () => {
    const items = sortedExercises(exercises, customSplitKey(custom.id), [custom]);
    expect(items.map(ex => ex.id)).toEqual(['b', 'a']);
    expect(items[0]).toBe(exercises[1]);
    expect(sortedExercises(exercises, 'Chest').map(ex => ex.id)).toEqual(['a']);
    expect(sortedExercises(exercises, 'custom:someone-elses-split', [custom])).toEqual([]);
  });
  it('uses the same logs and recency sorting in a custom split', () => {
    const logs = [{ id: 'log', user_id: 'u', exercise_id: 'a', date: '2026-12-06', max_kg: 50, reps: 8 }];
    expect(workoutExercises(exercises, customSplitKey(custom.id), logs, 'u', [custom]).map(ex => ex.id)).toEqual(['a', 'b']);
  });
  it('validates names without limiting them to Latin characters', () => {
    expect(validateCustomSplitName('  Treino A  ', ['Chest'], [])).toBe('Treino A');
    expect(validateCustomSplitName('身体', [], [])).toBe('身体');
    expect(() => validateCustomSplitName('chest', ['Chest'], [])).toThrow();
    expect(() => validateCustomSplitName('UPPER BODY', [], [custom])).toThrow();
    expect(() => validateCustomSplitName('', [], [])).toThrow();
    expect(() => validateCustomSplitName('a'.repeat(41), [], [])).toThrow();
    expect(validateCustomSplitName('Upper body', [], [custom], custom.id)).toBe('Upper body');
  });
});
