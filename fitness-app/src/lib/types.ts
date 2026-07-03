export interface Exercise {
  id: string;
  name: string;
  category: string;        // parte do corpo (10 valores, ex: "chest", "upper legs")
  equipment: string;       // 28 valores (ex: "barbell", "body weight")
  target: string;          // músculo-alvo (ex: "abs", "pectorals")
  secondaryMuscles: string[];
  steps: string[];         // instruções passo-a-passo em inglês
}
