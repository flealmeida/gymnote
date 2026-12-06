import { createClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { createCloudRepository } from './cloudRepository';
import type { Exercise } from './domain';

const user = { id: '00000000-0000-4000-8000-000000000001', email: 'member@example.com', user_metadata: { name: 'Member' } };
const exercise: Exercise = { id: 'exercise-123', name: 'Row', split: 'Back', image_url: '/row.webp', order: 0 };
function fixture(handler: (url: URL, init: RequestInit) => Response, customTables = false) {
  const fetcher = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    const parsed = new URL(String(url));
    if (!customTables && /\/rest\/v1\/custom_(?:splits|split_exercises)$/.test(parsed.pathname)) return json([]);
    return handler(parsed, init ?? {});
  });
  const client = createClient('https://gym.test', 'publishable-test', { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: fetcher } });
  return { repo: createCloudRepository(client, user), fetcher };
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('private cloud repository', () => {
  it('reloads custom membership in its saved order without duplicating source exercises', async () => {
    const seed = { ...exercise, source_id: '123', source_split: 'Back', favorite: false, archived: false };
    const second = { ...seed, id: 'exercise-456', source_id: '456', source_split: 'Chest', split: 'Chest', name: 'Press', order: 1 };
    const { repo } = fixture((url, init) => {
      const table = url.pathname.split('/').at(-1);
      if (table === 'profiles') return init.method === 'POST' ? json(null, 201) : json({ id: user.id, name: 'Member' });
      expect(url.searchParams.get('user_id')).toBe(`eq.${user.id}`);
      if (table === 'exercises') return json([seed, second].map(item => ({ ...item, user_id: user.id, sort_order: item.order })));
      if (table === 'custom_splits') return json([{ user_id: user.id, id: 'mix', name: 'Upper body', sort_order: 2 }]);
      if (table === 'custom_split_exercises') {
        expect(url.searchParams.get('order')).toBe('split_id.asc,exercise_id.asc');
        return json([{ user_id: user.id, split_id: 'mix', exercise_id: seed.id, sort_order: 1 }, { user_id: user.id, split_id: 'mix', exercise_id: second.id, sort_order: 0 }]);
      }
      return json([]);
    }, true);
    const snapshot = await repo.load([seed, second]);
    expect(snapshot.customSplits).toEqual([{ id: 'mix', name: 'Upper body', exercise_ids: [second.id, seed.id], order: 2 }]);
    expect(snapshot.exercises).toHaveLength(2);
    expect(snapshot.exercises.find(ex => ex.id === second.id)?.split).toBe('Chest');
  });
  it('saves custom split membership atomically with the authenticated owner supplied by the RPC', async () => {
    const custom = { id: '00000000-0000-4000-8000-000000000123', name: 'Upper body', exercise_ids: ['exercise-123'], order: 0 };
    const { repo } = fixture((url, init) => {
      expect(url.pathname).toBe('/rest/v1/rpc/save_custom_split');
      expect(JSON.parse(String(init.body))).toEqual({ p_split_id: custom.id, p_name: custom.name, p_exercise_ids: custom.exercise_ids });
      return json(custom);
    });
    expect(await repo.saveCustomSplit(custom)).toEqual(custom);
  });
  it('does not claim a custom split was saved after a rejected membership', async () => {
    const { repo } = fixture(() => json({ message: 'foreign key violation', code: '23503' }, 409));
    await expect(repo.saveCustomSplit({ id: 'custom', name: 'Upper body', exercise_ids: ['not-mine'], order: 0 })).rejects.toThrow();
  });
  it('keeps the latest cloud image and favorite when another device saves an older editor', async () => {
    const current = { ...exercise, user_id: user.id, sort_order: 7, favorite: true, image_url: `upload:${exercise.id}`, image_path: `${user.id}/new-image` };
    const { repo } = fixture((url, init) => {
      expect(url.pathname).toBe('/rest/v1/exercises');
      if (init.method === 'PATCH') {
        expect(JSON.parse(String(init.body))).toEqual({ name: 'Renamed Row', split: 'Back' });
        return json({ ...current, name: 'Renamed Row' });
      }
      return json(current);
    });
    const saved = await repo.saveExercise({ ...exercise, name: 'Renamed Row', image_path: `${user.id}/deleted-old-image`, favorite: false });
    expect(saved).toMatchObject({ name: 'Renamed Row', image_path: current.image_path, favorite: true, order: 7 });
  });
  it('imports local catalog edits and replacement images into untouched cloud defaults', async () => {
    const seed = { ...exercise, source_id: '123', source_split: 'Back', favorite: false, archived: false };
    let updated: Record<string, unknown> = {};
    let uploads = 0;
    const { repo } = fixture((url, init) => {
      if (url.pathname.includes('/storage/')) { uploads++; return json({ Key: 'saved' }); }
      const table = url.pathname.split('/').at(-1);
      if (table === 'profiles') return init.method === 'POST' ? json(null, 201) : json({ id: user.id, name: 'Member' });
      if (table === 'exercises' && init.method === 'PATCH') { updated = JSON.parse(String(init.body)); return new Response(null, { status: 204 }); }
      if (table === 'exercises') return json([{ ...seed, user_id: user.id, sort_order: 0 }]);
      return json([]);
    });
    await repo.importLocal({ profile: { id: 'local', name: 'Member', email: '' }, exercises: [{ ...seed, id: 'pull-123', name: 'My Row', split: 'Arms', image_url: 'upload:pull-123' }], images: { 'pull-123': new Blob(['image'], { type: 'image/webp' }) }, logs: [] }, [seed]);
    expect(uploads).toBe(1);
    expect(updated).toMatchObject({ name: 'My Row', split: 'Arms', image_url: `upload:${seed.id}` });
    expect(String(updated.image_path)).toMatch(new RegExp(`^${user.id}/`));
  });
  it('keeps already customized cloud names, splits and images when importing older device data', async () => {
    const seed = { ...exercise, source_id: '123', source_split: 'Back', favorite: false, archived: false };
    const current = { ...seed, name: 'Cloud Row', split: 'Chest', user_id: user.id, sort_order: 9, image_url: `upload:${seed.id}`, image_path: `${user.id}/cloud-image` };
    const { repo } = fixture((url, init) => {
      const table = url.pathname.split('/').at(-1);
      if (url.pathname.includes('/storage/')) {
        expect(init.method ?? 'GET').toBe('GET');
        return new Response(new Blob(['cloud-image'], { type: 'image/webp' }));
      }
      if (table === 'profiles') return init.method === 'POST' ? json(null, 201) : json({ id: user.id, name: 'Member' });
      if (table === 'exercises') {
        expect(init.method ?? 'GET').toBe('GET');
        return json([current]);
      }
      return json([]);
    });
    const snapshot = await repo.importLocal({ profile: { id: 'local', name: 'Member', email: '' }, exercises: [{ ...seed, id: 'pull-123', name: 'Local Row', split: 'Arms', order: 12, image_url: 'upload:pull-123' }], images: { 'pull-123': new Blob(['local-image'], { type: 'image/webp' }) }, logs: [] }, [seed]);
    expect(snapshot.exercises[0]).toMatchObject({ name: 'Cloud Row', split: 'Chest', order: 9, image_path: current.image_path });
  });
  it('loads history beyond 1,000 sessions without dropping records or reading another user', async () => {
    const seed = { ...exercise, source_id: '123', source_split: 'Back', favorite: false, archived: false };
    const pages: number[] = [];
    const { repo } = fixture((url, init) => {
      const table = url.pathname.split('/').at(-1);
      if (table === 'profiles') return init.method === 'POST' ? json(null, 201) : json({ id: user.id, name: 'Member' });
      expect(url.searchParams.get('user_id')).toBe(`eq.${user.id}`);
      if (table === 'exercises') return json([{ ...seed, user_id: user.id, sort_order: 0 }]);
      const offset = Number(url.searchParams.get('offset'));
      pages.push(offset);
      return json(Array.from({ length: Math.min(500, 1201 - offset) }, (_, index) => ({
        id: `row-${index + offset}`, user_id: user.id, exercise_id: exercise.id,
        date: new Date(Date.UTC(2020, 0, index + offset + 1)).toISOString().slice(0, 10), max_kg: '50.5', reps: 8,
      })));
    });
    const snapshot = await repo.load([seed]);
    expect(pages).toEqual([0, 500, 1000]);
    expect(snapshot.logs).toHaveLength(1201);
    expect(new Set(snapshot.logs.map(log => log.id)).size).toBe(1201);
    expect(snapshot.logs[0].max_kg).toBe(50.5);
  });
  it('imports legacy IDs into the matching cloud exercise and preserves existing cloud dates', async () => {
    const seed = { ...exercise, source_id: '123', source_split: 'Back', favorite: false, archived: false };
    let imported: Record<string, unknown>[] = [];
    const { repo } = fixture((url, init) => {
      const table = url.pathname.split('/').at(-1);
      if (table === 'profiles') return init.method === 'POST' ? json(null, 201) : json({ id: user.id, name: 'Member' });
      if (table === 'exercises') return json([{ ...seed, user_id: user.id, sort_order: 0 }]);
      if (table === 'logs' && init.method === 'POST') {
        expect(new Headers(init.headers).get('Prefer')).toContain('resolution=ignore-duplicates');
        imported = JSON.parse(String(init.body)); return json(null, 201);
      }
      return json([]);
    });
    await repo.importLocal({
      profile: { id: 'local', name: 'Member', email: '' }, exercises: [{ ...seed, id: 'pull-123' }], images: {},
      logs: [{ id: 'old', user_id: 'local', exercise_id: 'pull-123', date: '2026-12-01', max_kg: 50, reps: 8 }, { id: 'not-mine', user_id: 'someone-else', exercise_id: 'pull-123', date: '2026-12-02', max_kg: 99, reps: 8 }],
    }, [seed]);
    expect(imported).toEqual([{ user_id: user.id, exercise_id: seed.id, date: '2026-12-01', max_kg: 50, reps: 8 }]);
  });
  it('binds log writes to the authenticated user and uses one exercise/date conflict target', async () => {
    let payload: Record<string, unknown> = {};
    const { repo } = fixture((url, init) => {
      expect(url.pathname).toBe('/rest/v1/logs');
      expect(url.searchParams.get('on_conflict')).toBe('user_id,exercise_id,date');
      expect(new Headers(init.headers).get('Prefer')).toContain('resolution=merge-duplicates');
      payload = JSON.parse(String(init.body));
      return json(null, 201);
    });
    await repo.saveLog({ id: 'ignored', user_id: 'another-user', exercise_id: exercise.id, date: '2026-12-05', max_kg: 50, reps: 8 });
    expect(payload).toMatchObject({ user_id: user.id, exercise_id: exercise.id, date: '2026-12-05', max_kg: 50, reps: 8 });
    expect(payload.id).toBeUndefined();
  });
  it('deletes only the signed-in user and selected exercise/date', async () => {
    const { repo, fetcher } = fixture((url, init) => {
      expect(init.method).toBe('DELETE');
      expect(url.searchParams.get('user_id')).toBe(`eq.${user.id}`);
      expect(url.searchParams.get('exercise_id')).toBe(`eq.${exercise.id}`);
      expect(url.searchParams.get('date')).toBe('eq.2026-12-05');
      return new Response(null, { status: 204 });
    });
    await repo.deleteLog({ user_id: 'another-user', exercise_id: exercise.id, date: '2026-12-05' });
    expect(fetcher).toHaveBeenCalledOnce();
  });
  it('reports server failure instead of claiming an entry was saved', async () => {
    const { repo } = fixture(() => json({ message: 'permission denied', code: '42501' }, 403));
    await expect(repo.saveLog({ id: '', user_id: user.id, exercise_id: exercise.id, date: '2026-12-05', max_kg: 50, reps: 8 })).rejects.toThrow();
  });
  it('updates only the favorite field so stale card data cannot overwrite edits', async () => {
    const { repo } = fixture((url, init) => {
      expect(url.searchParams.get('user_id')).toBe(`eq.${user.id}`);
      expect(url.searchParams.get('id')).toBe(`eq.${exercise.id}`);
      expect(JSON.parse(String(init.body))).toEqual({ favorite: true });
      return json({ ...exercise, user_id: user.id, sort_order: 0, favorite: true });
    });
    expect(await repo.setFavorite(exercise.id, true)).toMatchObject({ id: exercise.id, favorite: true });
  });
});
