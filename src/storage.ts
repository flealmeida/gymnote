import { openDB, type DBSchema } from 'idb';
import { logKey, type Exercise, type Log, type Profile, type Snapshot } from './domain';
import { reconcileCatalog } from './catalogSync';

interface GymDB extends DBSchema {
  exercises: { key: string; value: Exercise };
  logs: { key: string; value: Log };
  images: { key: string; value: Blob };
  settings: { key: string; value: Profile | boolean };
}
export function createRepository(name = 'gym-note-v1') {
  const database = openDB<GymDB>(name, 1, {
    upgrade(db) {
      db.createObjectStore('exercises', { keyPath: 'id' });
      db.createObjectStore('logs', { keyPath: 'id' });
      db.createObjectStore('images');
      db.createObjectStore('settings');
    },
  });
  return {
    async hasImportedHistory(): Promise<boolean> {
      return (await (await database).get('settings', 'history-imported')) === true;
    },
    async markHistoryImported(): Promise<void> {
      await (await database).put('settings', true, 'history-imported');
    },
    async load(seed: Exercise[]): Promise<Snapshot> {
      const db = await database;
      // One transaction keeps concurrent first loads from seeding over user edits.
      const tx = db.transaction(['settings', 'exercises'], 'readwrite');
      if (!await tx.objectStore('settings').get('seeded')) {
        for (const exercise of seed) await tx.objectStore('exercises').put(exercise);
        await tx.objectStore('settings').put({ id: 'local', name: 'Fábio', email: '' }, 'profile');
        await tx.objectStore('settings').put(true, 'seeded');
      } else {
        const store = tx.objectStore('exercises');
        const stored = await store.getAll();
        for (const exercise of reconcileCatalog(stored, seed)) await store.put(exercise);
      }
      await tx.done;
      const read = db.transaction(['exercises', 'logs', 'images', 'settings'], 'readonly');
      const [exercises, logs, images, keys, profile] = await Promise.all([
        read.objectStore('exercises').getAll(), read.objectStore('logs').getAll(),
        read.objectStore('images').getAll(), read.objectStore('images').getAllKeys(), read.objectStore('settings').get('profile'),
      ]);
      await read.done;
      return { exercises, logs, images: Object.fromEntries(keys.map((key, i) => [key, images[i]])), profile: profile as Profile };
    },
    async saveLog(log: Log): Promise<void> {
      const db = await database;
      const tx = db.transaction('logs', 'readwrite');
      await tx.store.put({ ...log, id: logKey(log) });
      await tx.done;
    },
    async deleteLog(log: Pick<Log, 'user_id' | 'exercise_id' | 'date'>): Promise<void> {
      const db = await database;
      const tx = db.transaction('logs', 'readwrite');
      await tx.store.delete(logKey(log));
      await tx.done;
    },
    async saveExercise(exercise: Exercise, image?: Blob): Promise<void> {
      const db = await database;
      const tx = db.transaction(['exercises', 'images'], 'readwrite');
      await tx.objectStore('exercises').put(exercise);
      if (image) await tx.objectStore('images').put(image, exercise.id);
      await tx.done;
    },
    async setFavorite(id: string, favorite: boolean): Promise<Exercise> {
      const db = await database;
      const tx = db.transaction('exercises', 'readwrite');
      const exercise = await tx.store.get(id);
      if (!exercise) throw new Error('Exercise not found.');
      const updated = { ...exercise, favorite };
      await tx.store.put(updated);
      await tx.done;
      return updated;
    },
    async saveOrder(exercises: Exercise[]): Promise<void> {
      const db = await database;
      const tx = db.transaction('exercises', 'readwrite');
      for (const exercise of exercises) await tx.store.put(exercise);
      await tx.done;
    },
    async saveProfile(profile: Profile): Promise<void> {
      const db = await database;
      const tx = db.transaction('settings', 'readwrite');
      await tx.store.put(profile, 'profile');
      await tx.done;
    },
  };
}
