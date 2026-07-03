import { categoryColor, categoryLabel, equipmentLabel } from "../labels";

describe("categoryLabel", () => {
  test("traduz categorias conhecidas", () => {
    expect(categoryLabel("chest")).toBe("Peito");
    expect(categoryLabel("upper legs")).toBe("Coxas");
  });
  test("devolve o valor original se desconhecido", () => {
    expect(categoryLabel("mystery")).toBe("mystery");
  });
});

describe("equipmentLabel", () => {
  test("traduz equipamentos conhecidos", () => {
    expect(equipmentLabel("body weight")).toBe("Peso corporal");
    expect(equipmentLabel("dumbbell")).toBe("Halteres");
  });
  test("devolve o valor original se desconhecido", () => {
    expect(equipmentLabel("mystery machine")).toBe("mystery machine");
  });
});

describe("categoryColor", () => {
  test("devolve uma cor hex para categorias conhecidas", () => {
    expect(categoryColor("chest")).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });
  test("devolve cor de fallback para desconhecidas", () => {
    expect(categoryColor("mystery")).toBe("#6B7280");
  });
});
