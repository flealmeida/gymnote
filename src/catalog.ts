import { formatExerciseName, type Exercise } from './domain';
declare const __GYM_SPLITS__: string[];
export const SPLITS = __GYM_SPLITS__;
const images = import.meta.glob('/Images/**/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const CATALOG: Exercise[] = Object.entries(images).sort(([a], [b]) => a.localeCompare(b)).map(([path, url], index) => {
  const segments = path.split('/');
  const file = segments.at(-1)!;
  const split = segments[2];
  const id = file.match(/^\d+/)![0];
  return { id: `exercise-${id}`, source_id: id, source_split: split, split, name: formatExerciseName(file), image_url: url, order: index };
});
