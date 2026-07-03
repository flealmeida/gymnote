import { Exercise } from "./types";

export interface Filters {
  query: string;
  category: string | null;
  equipment: string | null;
}

/** Minúsculas e sem acentos, para pesquisa tolerante. */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function filterExercises(exercises: Exercise[], filters: Filters): Exercise[] {
  const q = normalize(filters.query.trim());
  return exercises.filter((ex) => {
    if (q && !normalize(ex.name).includes(q)) return false;
    if (filters.category && ex.category !== filters.category) return false;
    if (filters.equipment && ex.equipment !== filters.equipment) return false;
    return true;
  });
}

export function uniqueValues(
  exercises: Exercise[],
  key: "category" | "equipment"
): string[] {
  return [...new Set(exercises.map((ex) => ex[key]))].sort();
}
