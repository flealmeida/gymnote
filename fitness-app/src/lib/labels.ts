const CATEGORY_LABELS: Record<string, string> = {
  back: "Back",
  cardio: "Cardio",
  chest: "Chest",
  "lower arms": "Forearms",
  "lower legs": "Calves",
  neck: "Neck",
  shoulders: "Shoulders",
  "upper arms": "Arms",
  "upper legs": "Thighs",
  waist: "Core",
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
  assisted: "Assisted",
  band: "Band",
  barbell: "Barbell",
  "body weight": "Body weight",
  "bosu ball": "BOSU ball",
  cable: "Cable",
  dumbbell: "Dumbbell",
  "elliptical machine": "Elliptical",
  "ez barbell": "EZ barbell",
  hammer: "Hammer",
  kettlebell: "Kettlebell",
  "leverage machine": "Machine",
  "medicine ball": "Medicine ball",
  "olympic barbell": "Olympic barbell",
  "resistance band": "Resistance band",
  roller: "Roller",
  rope: "Rope",
  "skierg machine": "SkiErg",
  "sled machine": "Sled",
  "smith machine": "Smith machine",
  "stability ball": "Stability ball",
  "stationary bike": "Stationary bike",
  "stepmill machine": "Stepmill",
  tire: "Tire",
  "trap bar": "Trap bar",
  "upper body ergometer": "Upper body ergometer",
  weighted: "Weighted",
  "wheel roller": "Ab wheel",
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
