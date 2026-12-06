import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOG, SPLITS } from './catalog';
import { historyDefaultSplit, historyExercises } from './history';
import { sortedExercises } from './domain';

describe('folder-based catalog', () => {
  it('uses the Images folders and includes every exercise once with a formatted name', () => {
    const root = new URL('../Images/', import.meta.url);
    const folders = readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory());
    expect(SPLITS).toEqual(folders.map(entry => entry.name).sort((a, b) => a.localeCompare(b)));
    for (const folder of folders) {
      const files = readdirSync(new URL(`${folder.name}/`, root)).filter(name => name.endsWith('.webp'));
      const items = CATALOG.filter(ex => ex.split === folder.name);
      expect(items.map(ex => ex.source_id).sort()).toEqual(files.map(file => file.match(/^\d+/)![0]).sort());
      expect(items.every(ex => ex.source_split === folder.name && ex.image_url && !/\d{8}|_small|__GREEN|\.webp/.test(ex.name))).toBe(true);
    }
    expect(new Set(CATALOG.map(ex => ex.id)).size).toBe(CATALOG.length);
  });
  it('keeps removed assets out of training and split history while retaining their metadata', () => {
    const active = { ...CATALOG[0], id: 'active' };
    const archived = { ...active, id: 'removed', archived: true };
    const entries = [{ id: 'entry', exercise_id: archived.id, user_id: 'local', date: '2026-12-05', max_kg: 50, reps: 8 }];
    expect(sortedExercises([archived, active], active.split)).toEqual([active]);
    expect(historyExercises([archived, active], entries, 'local', active.split)).toEqual([active]);
    expect(historyDefaultSplit([{ ...archived, split: 'Removed split' }, active], entries, 'local')).toBe(active.split);
  });
});
