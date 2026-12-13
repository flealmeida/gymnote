import { describe, expect, it } from 'vitest';
import { readExerciseView, saveExerciseView } from './exerciseView';

function memory() {
  const entries = new Map<string, string>();
  return { entries, getItem: (key: string) => entries.get(key) ?? null, setItem: (key: string, value: string) => { entries.set(key, value); } };
}
describe('exercise view preference', () => {
  it('starts in grid and remembers a choice for the same account', () => {
    const storage = memory();
    expect(readExerciseView('one', storage)).toBe('grid');
    saveExerciseView('one', 'list', storage);
    expect(readExerciseView('one', storage)).toBe('list');
    saveExerciseView('one', 'grid', storage);
    expect(readExerciseView('one', storage)).toBe('grid');
  });
  it('does not apply one account’s preference to another', () => {
    const storage = memory(); saveExerciseView('one', 'list', storage);
    expect(readExerciseView('two', storage)).toBe('grid');
    expect([...storage.entries.values()]).toEqual(['list']);
  });
  it('falls back safely when browser storage is unavailable or invalid', () => {
    const storage = { getItem: () => { throw new Error('Blocked'); }, setItem: () => { throw new Error('Quota'); } };
    expect(readExerciseView('one', storage)).toBe('grid');
    expect(() => saveExerciseView('one', 'list', storage)).not.toThrow();
    expect(readExerciseView('one', { ...storage, getItem: () => 'unexpected' })).toBe('grid');
  });
});
