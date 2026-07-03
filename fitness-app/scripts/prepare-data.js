const fs = require("fs");
const path = require("path");

function splitIntoSteps(text) {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function transformRecord(record) {
  const hasSteps =
    record.instruction_steps &&
    Array.isArray(record.instruction_steps.en) &&
    record.instruction_steps.en.length > 0;
  return {
    id: record.id,
    name: record.name,
    category: record.category,
    equipment: record.equipment,
    target: record.target,
    secondaryMuscles: record.secondary_muscles || [],
    steps: hasSteps ? record.instruction_steps.en : splitIntoSteps(record.instructions.en),
  };
}

function validate(exercise) {
  for (const field of ["id", "name", "category", "equipment", "target"]) {
    if (!exercise[field] || typeof exercise[field] !== "string") {
      throw new Error(`Campo "${field}" em falta no exercício ${exercise.id || "(sem id)"}`);
    }
  }
  if (!Array.isArray(exercise.steps) || exercise.steps.length === 0) {
    throw new Error(`Exercício sem passos: ${exercise.id}`);
  }
}

function main() {
  const sourcePath = path.join(
    __dirname, "..", "..", "exercises-dataset", "data", "exercises.json"
  );
  const outputDir = path.join(__dirname, "..", "assets", "data");
  const raw = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
  const prepared = raw.map(transformRecord);
  prepared.forEach(validate);
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, "exercises.json"), JSON.stringify(prepared));
  console.log(`OK: ${prepared.length} exercícios escritos em assets/data/exercises.json`);
}

if (require.main === module) {
  main();
}

module.exports = { splitIntoSteps, transformRecord };
