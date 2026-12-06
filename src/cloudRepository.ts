import type { SupabaseClient } from '@supabase/supabase-js';
import { logKey, type Exercise, type Log, type Profile, type Snapshot, type CustomSplit } from './domain';
import { reconcileCatalog } from './catalogSync';

type Member = { id: string; email?: string; user_metadata?: { name?: string } };
type ExerciseRow = Omit<Exercise, 'order'> & { user_id: string; sort_order: number };
type CustomSplitRow = { user_id: string; id: string; name: string; sort_order: number };
type MembershipRow = { user_id: string; split_id: string; exercise_id: string; sort_order: number };
const bucket = 'exercise-images';
const fromRow = ({ user_id: _owner, sort_order, ...exercise }: ExerciseRow): Exercise => ({ ...exercise, order: sort_order });
const toRow = (exercise: Exercise, user: string): ExerciseRow => ({
  user_id: user, id: exercise.id, name: exercise.name, split: exercise.split,
  image_url: exercise.image_url, image_path: exercise.image_path,
  sort_order: exercise.order, favorite: Boolean(exercise.favorite), archived: Boolean(exercise.archived),
  source_id: exercise.source_id, source_split: exercise.source_split,
});

export function createCloudRepository(client: SupabaseClient, user: Member) {
  async function uploadImage(id: string, image: Blob): Promise<string> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 12 * 1024 * 1024) throw new Error('Choose a JPG, PNG or WebP image under 12 MB.');
    const path = `${user.id}/${encodeURIComponent(id)}/${crypto.randomUUID()}`;
    const { error } = await client.storage.from(bucket).upload(path, image, { contentType: image.type });
    if (error) throw error;
    return path;
  }
  async function rows<T>(table: string, order: string, tie?: string): Promise<T[]> {
    const result: T[] = [];
    // Supabase's default response limit is 1,000 rows. History must not silently stop there.
    for (let offset = 0; ; offset += 500) {
      let query = client.from(table).select('*').eq('user_id', user.id).order(order);
      if (tie) query = query.order(tie);
      const { data, error } = await query.range(offset, offset + 499);
      if (error) throw error;
      result.push(...data as T[]);
      if (data.length < 500) return result;
    }
  }
  async function storeExercise(exercise: Exercise, image?: Blob, ignoreDuplicate = false): Promise<Exercise> {
    let path: string | undefined;
    if (image) {
      path = await uploadImage(exercise.id, image);
    }
    const next = path ? { ...exercise, image_path: path, image_url: `upload:${exercise.id}` } : exercise;
    const { error } = await client.from('exercises').upsert(toRow(next, user.id), { onConflict: 'user_id,id', ignoreDuplicates: ignoreDuplicate });
    if (error) {
      if (path) await client.storage.from(bucket).remove([path]);
      throw error;
    }
    if (path && exercise.image_path) await client.storage.from(bucket).remove([exercise.image_path]);
    return next;
  }
  const repository = {
    async load(seed: Exercise[]): Promise<Snapshot> {
      const name = user.user_metadata?.name?.trim().slice(0, 80) || 'Gym friend';
      const { error: seedError } = await client.from('profiles').upsert({ id: user.id, name }, { onConflict: 'id', ignoreDuplicates: true });
      if (seedError) throw seedError;
      const [{ data: profile, error: profileError }, existing] = await Promise.all([
        client.from('profiles').select('id,name').eq('id', user.id).single(), rows<ExerciseRow>('exercises', 'id'),
      ]);
      if (profileError) throw profileError;
      const stored = existing.map(fromRow);
      const reconciled = reconcileCatalog(stored, seed);
      const byId = new Map(stored.map(ex => [ex.id, ex]));
      for (const exercise of reconciled) {
        const previous = byId.get(exercise.id);
        if (!previous) { await storeExercise(exercise, undefined, true); continue; }
        // Refresh catalog fields only. Never write stale favorites, names or manual order on load.
        const changes = Object.fromEntries((['image_url', 'source_id', 'source_split', 'split', 'archived'] as const)
          .filter(key => previous[key] !== exercise[key]).map(key => [key, exercise[key]]));
        if (Object.keys(changes).length) {
          const { error } = await client.from('exercises').update(changes).eq('user_id', user.id).eq('id', exercise.id);
          if (error) throw error;
        }
      }
      const [exerciseRows, logRows, customRows, memberships] = await Promise.all([
        rows<ExerciseRow>('exercises', 'id'), rows<Log>('logs', 'id'),
        rows<CustomSplitRow>('custom_splits', 'id'), rows<MembershipRow>('custom_split_exercises', 'split_id', 'exercise_id'),
      ]);
      const customSplits: CustomSplit[] = customRows.map(split => ({ id: split.id, name: split.name, order: split.sort_order, exercise_ids: memberships.filter(item => item.split_id === split.id).sort((a, b) => a.sort_order - b.sort_order).map(item => item.exercise_id) }));
      const exercises = exerciseRows.map(fromRow);
      const images: Record<string, Blob> = {};
      await Promise.all(exercises.filter(ex => ex.image_path).map(async exercise => {
        const { data, error } = await client.storage.from(bucket).download(exercise.image_path!);
        if (!error && data) images[exercise.id] = data;
      }));
      return { exercises, logs: logRows.map(log => ({ ...log, max_kg: Number(log.max_kg), id: logKey(log) })), profile: { ...profile, email: user.email ?? '' }, images, customSplits };
    },
    async saveCustomSplit(split: CustomSplit): Promise<CustomSplit> {
      const { data, error } = await client.rpc('save_custom_split', { p_split_id: split.id, p_name: split.name.trim(), p_exercise_ids: [...new Set(split.exercise_ids)] });
      if (error) throw new Error(error.code === '23505' ? 'You already have a custom split with this name.' : 'Could not save your split. Check your connection and try again.');
      return data as CustomSplit;
    },
    async saveLog(log: Log): Promise<void> {
      const { error } = await client.from('logs').upsert({
        user_id: user.id, exercise_id: log.exercise_id, date: log.date, max_kg: log.max_kg, reps: log.reps,
      }, { onConflict: 'user_id,exercise_id,date' });
      if (error) throw error;
    },
    async deleteLog(log: Pick<Log, 'user_id' | 'exercise_id' | 'date'>): Promise<void> {
      const { error } = await client.from('logs').delete().eq('user_id', user.id).eq('exercise_id', log.exercise_id).eq('date', log.date);
      if (error) throw error;
    },
    async saveExercise(exercise: Exercise, image?: Blob): Promise<Exercise> {
      const { data: current, error: readError } = await client.from('exercises').select('*').eq('user_id', user.id).eq('id', exercise.id).maybeSingle();
      if (readError) throw readError;
      if (!current) return storeExercise(exercise, image);
      const path = image ? await uploadImage(exercise.id, image) : undefined;
      // The editor owns name/split/image only. Keep the latest remote favorite, order and image.
      const changes = { name: exercise.name, split: exercise.split, ...(path ? { image_path: path, image_url: `upload:${exercise.id}` } : {}) };
      const { data, error } = await client.from('exercises').update(changes).eq('user_id', user.id).eq('id', exercise.id).select('*').single();
      if (error) {
        if (path) await client.storage.from(bucket).remove([path]);
        throw error;
      }
      if (path && current.image_path) await client.storage.from(bucket).remove([current.image_path]);
      return fromRow(data as ExerciseRow);
    },
    async setFavorite(id: string, favorite: boolean): Promise<Exercise> {
      const { data, error } = await client.from('exercises').update({ favorite }).eq('user_id', user.id).eq('id', id).select('*').single();
      if (error) throw error;
      return fromRow(data as ExerciseRow);
    },
    async saveOrder(exercises: Exercise[]): Promise<void> {
      const { error } = await client.rpc('reorder_gym_exercises', { items: exercises.map(ex => ({ id: ex.id, sort_order: ex.order })) });
      if (error) throw error;
    },
    async saveProfile(profile: Profile): Promise<void> {
      const { error } = await client.from('profiles').update({ name: profile.name.trim() }).eq('id', user.id);
      if (error) throw error;
    },
    async importLocal(local: Snapshot, seed: Exercise[]): Promise<Snapshot> {
      const cloud = await repository.load(seed);
      const cloudSources = new Map(cloud.exercises.filter(ex => ex.source_id).map(ex => [ex.source_id, ex.id]));
      const ids = new Map<string, string>();
      const loggedIds = new Set(local.logs.filter(log => log.user_id === local.profile.id).map(log => log.exercise_id));
      for (const exercise of local.exercises) {
        const source = exercise.source_id ?? exercise.id.match(/-(\d+)$/)?.[1];
        const id = (source && cloudSources.get(source)) || exercise.id;
        const defaults = seed.find(ex => ex.id === id);
        const customized = defaults && (exercise.name !== defaults.name || exercise.split !== defaults.split || exercise.order !== defaults.order);
        if (!loggedIds.has(exercise.id) && !exercise.favorite && !exercise.image_url.startsWith('upload:') && !customized) continue;
        ids.set(exercise.id, id);
        const existing = cloud.exercises.find(ex => ex.id === id);
        if (!existing) await storeExercise({ ...exercise, id }, local.images[exercise.id], true);
        else {
          const changes: Partial<ExerciseRow> = {};
          if (exercise.favorite && !existing.favorite) changes.favorite = true;
          // Merge local customizations only when that cloud field is still a catalog default.
          if (defaults && existing.name === defaults.name && exercise.name !== defaults.name) changes.name = exercise.name;
          if (defaults && existing.split === defaults.split && exercise.split !== defaults.split) changes.split = exercise.split;
          if (defaults && existing.order === defaults.order && exercise.order !== defaults.order) changes.sort_order = exercise.order;
          const image = local.images[exercise.id];
          const path = image && !existing.image_path ? await uploadImage(id, image) : undefined;
          if (path) { changes.image_path = path; changes.image_url = `upload:${id}`; }
          if (Object.keys(changes).length) {
            const { error } = await client.from('exercises').update(changes).eq('user_id', user.id).eq('id', id);
            if (error) {
              if (path) await client.storage.from(bucket).remove([path]);
              throw error;
            }
          }
        }
      }
      const logs = local.logs.filter(log => log.user_id === local.profile.id && ids.has(log.exercise_id)).map(log => ({
        user_id: user.id, exercise_id: ids.get(log.exercise_id)!, date: log.date, max_kg: log.max_kg, reps: log.reps,
      }));
      for (let i = 0; i < logs.length; i += 250) {
        const { error } = await client.from('logs').upsert(logs.slice(i, i + 250), { onConflict: 'user_id,exercise_id,date', ignoreDuplicates: true });
        if (error) throw error;
      }
      return repository.load(seed);
    },
  };
  return repository;
}
export type CloudRepository = ReturnType<typeof createCloudRepository>;
