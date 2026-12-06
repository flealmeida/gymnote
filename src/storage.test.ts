import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { createRepository } from './storage';
import type { Exercise } from './domain';
const exercise: Exercise = { id: 'a', name: 'Hip Thrust', split: 'Glutes', image_url: '/hip.webp', order: 0 };
describe('device storage', () => {
  it('keeps custom uploads accessible when Push and Pull are replaced by Chest and Back', async () => {
    const repo = createRepository(`test-${crypto.randomUUID()}`);
    const custom = { ...exercise, id: 'my-custom-row', split: 'Pull', image_url: 'upload:my-custom-row', favorite: true };
    await repo.load([custom]);
    await repo.saveExercise(custom, new Blob(['custom-image']));
    const state = await repo.load([{ ...exercise, id: 'exercise-01971101', source_id: '01971101', source_split: 'Back', split: 'Back' }]);
    expect(state.exercises.find(ex => ex.id === custom.id)).toMatchObject({ split: 'Back', image_url: custom.image_url, favorite: true });
    expect(await state.images[custom.id].text()).toBe('custom-image');
  });
  it('moves bundled exercises by asset ID without losing logs, favorites or uploads', async () => {
    const repo = createRepository(`test-${crypto.randomUUID()}`);
    const old = { ...exercise, id: 'pull-01971101', split: 'Pull', favorite: true, image_url: 'upload:pull-01971101' };
    await repo.load([old]);
    await repo.saveExercise(old, new Blob(['my-image']));
    await repo.saveLog({ id: 'ignored', user_id: 'local', exercise_id: old.id, date: '2026-12-03', max_kg: 50, reps: 8 });
    const next = { ...exercise, id: 'exercise-01971101', source_id: '01971101', source_split: 'Back', split: 'Back', image_url: '/new.webp' };
    const state = await repo.load([next]);
    expect(state.exercises).toHaveLength(1);
    expect(state.exercises[0]).toMatchObject({ id: old.id, split: 'Back', favorite: true, source_id: '01971101', image_url: old.image_url });
    expect(state.logs[0].exercise_id).toBe(old.id);
    expect(await state.images[old.id].text()).toBe('my-image');
  });
  it('adds new assets, archives missing assets and restores them without losing their identity', async () => {
    const repo = createRepository(`test-${crypto.randomUUID()}`);
    const old = { ...exercise, id: 'glutes-12341101' };
    const next = { ...exercise, id: 'exercise-01161101', source_id: '01161101', source_split: 'Legs', split: 'Legs' };
    await repo.load([old]);
    await repo.setFavorite(old.id, true);
    let state = await repo.load([next]);
    expect(state.exercises.find(ex => ex.id === old.id)).toMatchObject({ archived: true, favorite: true });
    expect(state.exercises.find(ex => ex.id === next.id)).toMatchObject({ split: 'Legs', archived: false });
    state = await repo.load([next, { ...old, id: 'exercise-12341101', source_id: '12341101', source_split: 'Glutes' }]);
    expect(state.exercises.find(ex => ex.id === old.id)).toMatchObject({ archived: false, favorite: true });
    expect(state.exercises).toHaveLength(2);
  });
  it('retains user edits between builds but follows a subsequent source folder move', async () => {
    const repo = createRepository(`test-${crypto.randomUUID()}`);
    const source = { ...exercise, id: 'exercise-12341101', source_id: '12341101', source_split: 'Glutes' };
    await repo.load([source]);
    await repo.saveExercise({ ...source, name: 'My exercise', split: 'Legs', order: 12 });
    let state = await repo.load([{ ...source, image_url: '/new.webp' }]);
    expect(state.exercises[0]).toMatchObject({ split: 'Legs', name: 'My exercise', order: 12 });
    state = await repo.load([{ ...source, source_split: 'Core', split: 'Core' }]);
    expect(state.exercises[0]).toMatchObject({ split: 'Core', name: 'My exercise', order: 12 });
  });
  it('deletes only the selected user, exercise and date and persists the deletion', async () => {
    const name = `test-${crypto.randomUUID()}`;
    const repo = createRepository(name);
    await repo.load([exercise]);
    const base = { id: 'ignored', user_id: 'local', exercise_id: 'a', date: '2026-12-03', max_kg: 50, reps: 8 };
    await repo.saveLog(base);
    await repo.saveLog({ ...base, date: '2026-12-04' });
    await repo.saveLog({ ...base, user_id: 'other' });
    await repo.deleteLog(base);
    expect((await createRepository(name).load([])).logs.map(log => log.id).sort()).toEqual(['local:a:2026-12-04', 'other:a:2026-12-03']);
  });
  it('persists favorites across reloads, seed refreshes and manual reordering', async () => {
    const name = `test-${crypto.randomUUID()}`;
    const repo = createRepository(name);
    await repo.load([exercise]);
    await repo.setFavorite(exercise.id, true);
    const state = await createRepository(name).load([{ ...exercise, image_url: '/new.webp' }]);
    expect(state.exercises[0]).toMatchObject({ favorite: true, name: exercise.name, image_url: '/new.webp' });
    await repo.saveOrder(state.exercises.map(ex => ({ ...ex, order: 2 })));
    expect((await repo.load([])).exercises[0].favorite).toBe(true);
    await repo.setFavorite(exercise.id, false);
    expect((await createRepository(name).load([])).exercises[0]).toMatchObject({ favorite: false, order: 2 });
  });
  it('persists the order of multiple exercises as one transaction', async () => {
    const repo = createRepository(`test-${crypto.randomUUID()}`);
    const second = { ...exercise, id: 'b', name: 'Abduction', order: 1 };
    await repo.load([exercise, second]);
    await repo.saveOrder([{ ...second, order: 0 }, { ...exercise, order: 1 }]);
    const state = await repo.load([exercise, second]);
    expect(state.exercises.sort((a, b) => a.order - b.order).map(ex => ex.id)).toEqual(['b', 'a']);
  });
  it('refreshes changed bundled image hashes without resetting names, splits, or order', async () => {
    const repo = createRepository(`test-${crypto.randomUUID()}`);
    await repo.load([exercise]);
    await repo.saveExercise({ ...exercise, name: 'My Hip Thrust', split: 'Legs', order: 4 });
    const refreshed = await repo.load([{ ...exercise, image_url: '/hip-new-hash.webp' }]);
    expect(refreshed.exercises[0]).toEqual({ ...exercise, name: 'My Hip Thrust', split: 'Legs', order: 4, image_url: '/hip-new-hash.webp' });
    await repo.saveExercise({ ...exercise, image_url: 'upload:a' }, new Blob(['custom']));
    expect((await repo.load([{ ...exercise, image_url: '/hip-newer.webp' }])).exercises[0].image_url).toBe('upload:a');
  });
  it('seeds only once and preserves renamed exercises and profile across reloads', async () => {
    const name = `test-${crypto.randomUUID()}`;
    const repo = createRepository(name);
    await repo.load([exercise]);
    await repo.saveExercise({ ...exercise, name: 'My Hip Thrust', order: 3 });
    await repo.saveProfile({ id: 'local', name: 'Fábio', email: '' });
    const state = await createRepository(name).load([exercise]);
    expect(state.exercises).toEqual([{ ...exercise, name: 'My Hip Thrust', order: 3 }]);
    expect(state.profile.name).toBe('Fábio');
  });
  it('upserts a log and retains only one entry per exercise and local date', async () => {
    const repo = createRepository(`test-${crypto.randomUUID()}`);
    await repo.load([exercise]);
    const log = { id: 'local:a:2026-12-05', user_id: 'local', exercise_id: 'a', date: '2026-12-05', max_kg: 85, reps: 8 };
    await repo.saveLog(log);
    await repo.saveLog({ ...log, id: 'different-id', max_kg: 90 });
    const state = await repo.load([exercise]);
    expect(state.logs).toHaveLength(1);
    expect(state.logs[0].max_kg).toBe(90);
  });
  it('stores uploaded image blobs atomically with the exercise', async () => {
    const name = `test-${crypto.randomUUID()}`;
    const repo = createRepository(name);
    await repo.load([exercise]);
    await repo.saveExercise({ ...exercise, image_url: 'upload:a' }, new Blob(['image-content'], { type: 'image/webp' }));
    const state = await createRepository(name).load([]);
    expect(state.exercises[0].image_url).toBe('upload:a');
    expect(await state.images.a.text()).toBe('image-content');
  });
});
