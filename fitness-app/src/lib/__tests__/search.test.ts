import { filterExercises, normalize, uniqueValues } from "../search";
import { Exercise } from "../types";

const make = (overrides: Partial<Exercise>): Exercise => ({
  id: "0001",
  name: "push-up",
  category: "chest",
  equipment: "body weight",
  target: "pectorals",
  secondaryMuscles: [],
  steps: ["Do it."],
  ...overrides,
});

const exercises: Exercise[] = [
  make({ id: "1", name: "push-up", category: "chest", equipment: "body weight" }),
  make({ id: "2", name: "barbell bench press", category: "chest", equipment: "barbell" }),
  make({ id: "3", name: "pull-up", category: "back", equipment: "body weight" }),
];

describe("normalize", () => {
  test("remove acentos e põe em minúsculas", () => {
    expect(normalize("Flexão de Braços")).toBe("flexao de bracos");
  });
});

describe("filterExercises", () => {
  test("sem filtros devolve tudo", () => {
    expect(
      filterExercises(exercises, { query: "", category: null, equipment: null })
    ).toHaveLength(3);
  });

  test("pesquisa por nome ignora maiúsculas", () => {
    const result = filterExercises(exercises, { query: "PUSH", category: null, equipment: null });
    expect(result.map((e) => e.id)).toEqual(["1"]);
  });

  test("filtra por categoria", () => {
    const result = filterExercises(exercises, { query: "", category: "chest", equipment: null });
    expect(result.map((e) => e.id)).toEqual(["1", "2"]);
  });

  test("filtra por equipamento", () => {
    const result = filterExercises(exercises, { query: "", category: null, equipment: "body weight" });
    expect(result.map((e) => e.id)).toEqual(["1", "3"]);
  });

  test("combina pesquisa e filtros (AND)", () => {
    const result = filterExercises(exercises, {
      query: "up", category: "chest", equipment: "body weight",
    });
    expect(result.map((e) => e.id)).toEqual(["1"]);
  });
});

describe("uniqueValues", () => {
  test("devolve valores únicos ordenados", () => {
    expect(uniqueValues(exercises, "category")).toEqual(["back", "chest"]);
  });
});
