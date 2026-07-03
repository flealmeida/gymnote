import rawData from "../../assets/data/exercises.json";
import { Exercise } from "./types";

export const EXERCISES = rawData as Exercise[];

export function getExerciseById(id: string): Exercise | undefined {
  return EXERCISES.find((ex) => ex.id === id);
}
