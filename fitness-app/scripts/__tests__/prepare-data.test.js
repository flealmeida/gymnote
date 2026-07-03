const { splitIntoSteps, transformRecord } = require("../prepare-data");

describe("splitIntoSteps", () => {
  test("divide um parágrafo em frases", () => {
    const text = "Lie flat on your back. Place your hands behind your head. Repeat.";
    expect(splitIntoSteps(text)).toEqual([
      "Lie flat on your back.",
      "Place your hands behind your head.",
      "Repeat.",
    ]);
  });

  test("ignora espaços extra e não cria passos vazios", () => {
    expect(splitIntoSteps("One.   Two.  ")).toEqual(["One.", "Two."]);
  });
});

describe("transformRecord", () => {
  const base = {
    id: "0001",
    name: "3/4 sit-up",
    category: "waist",
    body_part: "waist",
    equipment: "body weight",
    instructions: { en: "First step. Second step." },
    instruction_steps: { en: ["First step.", "Second step."] },
    muscle_group: "hip flexors",
    secondary_muscles: ["hip flexors", "lower back"],
    target: "abs",
    media_id: "2gPfomN",
  };

  test("usa instruction_steps.en quando existe", () => {
    expect(transformRecord(base)).toEqual({
      id: "0001",
      name: "3/4 sit-up",
      category: "waist",
      equipment: "body weight",
      target: "abs",
      secondaryMuscles: ["hip flexors", "lower back"],
      steps: ["First step.", "Second step."],
    });
  });

  test("divide instructions.en quando instruction_steps não existe", () => {
    const { instruction_steps, ...noSteps } = base;
    expect(transformRecord(noSteps).steps).toEqual(["First step.", "Second step."]);
  });

  test("secondary_muscles em falta vira array vazio", () => {
    const { secondary_muscles, ...rest } = base;
    expect(transformRecord(rest).secondaryMuscles).toEqual([]);
  });
});
