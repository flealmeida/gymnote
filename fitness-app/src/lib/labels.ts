const CATEGORY_LABELS: Record<string, string> = {
  back: "Costas",
  cardio: "Cardio",
  chest: "Peito",
  "lower arms": "Antebraços",
  "lower legs": "Gémeos",
  neck: "Pescoço",
  shoulders: "Ombros",
  "upper arms": "Braços",
  "upper legs": "Coxas",
  waist: "Abdómen",
};

const CATEGORY_COLORS: Record<string, string> = {
  back: "#4E7DD4",
  cardio: "#E4572E",
  chest: "#C84B6B",
  "lower arms": "#7A6FF0",
  "lower legs": "#3AA17E",
  neck: "#8A8FA3",
  shoulders: "#E0A430",
  "upper arms": "#9C5BD1",
  "upper legs": "#2E9BB5",
  waist: "#D4763B",
};

const EQUIPMENT_LABELS: Record<string, string> = {
  assisted: "Assistido",
  band: "Elástico",
  barbell: "Barra",
  "body weight": "Peso corporal",
  "bosu ball": "Bola BOSU",
  cable: "Polia",
  dumbbell: "Halteres",
  "elliptical machine": "Elíptica",
  "ez barbell": "Barra EZ",
  hammer: "Hammer",
  kettlebell: "Kettlebell",
  "leverage machine": "Máquina",
  "medicine ball": "Bola medicinal",
  "olympic barbell": "Barra olímpica",
  "resistance band": "Banda de resistência",
  roller: "Rolo",
  rope: "Corda",
  "skierg machine": "SkiErg",
  "sled machine": "Sled",
  "smith machine": "Máquina Smith",
  "stability ball": "Bola de estabilidade",
  "stationary bike": "Bicicleta estática",
  "stepmill machine": "Stepmill",
  tire: "Pneu",
  "trap bar": "Barra hexagonal",
  "upper body ergometer": "Ergómetro de braços",
  weighted: "Com peso",
  "wheel roller": "Roda abdominal",
};

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function categoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? "#6B7280";
}

export function equipmentLabel(equipment: string): string {
  return EQUIPMENT_LABELS[equipment] ?? equipment;
}
