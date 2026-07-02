# Biblioteca de Exercícios — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App Android (React Native + Expo) de biblioteca de exercícios: pesquisa, filtros por grupo muscular/equipamento, detalhe com instruções passo-a-passo, e favoritos persistidos localmente.

**Architecture:** App Expo com expo-router (2 tabs + stack de detalhe). Dados: JSON reduzido gerado por script a partir de `exercises-dataset/data/exercises.json`, embutido no bundle e filtrado em memória. Favoritos num React Context com persistência AsyncStorage. Lógica de pesquisa/filtros em funções puras testadas com Jest.

**Tech Stack:** Expo (template default, expo-router), TypeScript, jest-expo, @react-native-async-storage/async-storage, @expo/vector-icons (incluído no Expo).

**Spec:** `docs/superpowers/specs/2026-07-02-exercise-library-app-design.md`

**Notas gerais para o executor:**
- Diretório raiz do projeto: `C:\Users\fleal\Documents\Code Projects\App - Fitness App`. Salvo indicação em contrário, os comandos correm dentro de `fitness-app/` (criado na Task 1).
- Shell: PowerShell (Windows). Node v22 já instalado.
- O dataset original em `exercises-dataset/` **nunca é modificado**. Tem o seu próprio `.git` e fica fora do repo raiz (ignorado na Task 1).
- Facto importante descoberto na exploração: cada registo do dataset já tem `instruction_steps.en` (array de passos). O script de preparação usa esse campo; o split por frases é só fallback.
- Os passos marcados **[CHECKPOINT COM O UTILIZADOR]** exigem o telemóvel do utilizador (Expo Go) — parar e pedir-lhe para verificar.
- Termina cada mensagem de commit com a linha: `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`

## Estrutura de ficheiros final

```
App - Fitness App/               (repo git raiz)
├── .gitignore                   (ignora exercises-dataset/, node_modules já vem do scaffold)
├── docs/superpowers/...         (specs e planos)
├── exercises-dataset/           (dataset clonado — ignorado, intocado)
└── fitness-app/                 (app Expo)
    ├── app/
    │   ├── _layout.tsx          (stack raiz + FavoritesProvider)
    │   ├── (tabs)/
    │   │   ├── _layout.tsx      (tabs Biblioteca/Favoritos)
    │   │   ├── index.tsx        (ecrã Biblioteca)
    │   │   └── favorites.tsx    (ecrã Favoritos)
    │   └── exercise/
    │       └── [id].tsx         (ecrã Detalhe)
    ├── assets/data/exercises.json   (gerado pela Task 3, commitado)
    ├── components/
    │   ├── ExerciseCard.tsx
    │   └── FilterChips.tsx
    ├── lib/
    │   ├── types.ts             (interface Exercise)
    │   ├── data.ts              (loader do JSON embutido)
    │   ├── search.ts            (funções puras de pesquisa/filtro)
    │   ├── labels.ts            (labels PT + cores por categoria)
    │   ├── favorites.tsx        (FavoritesProvider + useFavorites)
    │   └── __tests__/
    │       ├── search.test.ts
    │       └── labels.test.ts
    └── scripts/
        ├── prepare-data.js      (gera assets/data/exercises.json)
        └── __tests__/
            └── prepare-data.test.js
```

---

### Task 1: Scaffold do projeto Expo

**Files:**
- Create: `fitness-app/` (via create-expo-app)
- Create: `.gitignore` (na raiz do repo, fora de fitness-app/)

- [ ] **Step 1: Criar o projeto Expo** (na raiz `App - Fitness App`, NÃO dentro de fitness-app)

Run: `npx create-expo-app@latest fitness-app --yes`
Expected: pasta `fitness-app/` criada com template default (inclui expo-router, TypeScript, @expo/vector-icons). Como a raiz já é um repo git, o create-expo-app não cria outro `.git`.

- [ ] **Step 2: Limpar o código de exemplo do template**

Run (dentro de `fitness-app/`): `echo n | npm run reset-project`
Expected: o script pergunta se quer mover os ficheiros de exemplo; a resposta `n` apaga-os. Fica um `app/` mínimo com `index.tsx` e `_layout.tsx`.

Se o `echo n |` não funcionar (script fica pendurado), correr `npm run reset-project` e responder `n` manualmente, ou apagar as pastas `app-example/` criadas.

- [ ] **Step 3: Criar `.gitignore` na raiz do repo** (ficheiro novo em `App - Fitness App/.gitignore`)

```gitignore
# dataset clonado (tem o seu proprio repo git; nunca commitado aqui)
exercises-dataset/
```

- [ ] **Step 4: Verificar que o TypeScript compila**

Run (dentro de `fitness-app/`): `npx tsc --noEmit`
Expected: sem erros (exit 0). Se `tsconfig.json` ainda não existir, correr primeiro `npx expo customize tsconfig.json` ou simplesmente `npx expo start` uma vez (gera-o) e cancelar.

- [ ] **Step 5: Commit**

```powershell
git add .gitignore fitness-app
git commit -m "feat: scaffold da app Expo (template default, expo-router)"
```

---

### Task 2: Configurar Jest

**Files:**
- Modify: `fitness-app/package.json`

- [ ] **Step 1: Instalar dependências de teste**

Run (dentro de `fitness-app/`): `npx expo install jest-expo jest @types/jest`
Expected: dependências adicionadas ao package.json sem erros.

- [ ] **Step 2: Configurar o Jest no `package.json`**

Adicionar ao `package.json` (juntar ao objeto `scripts` existente e criar a chave `jest` no nível de topo):

```json
{
  "scripts": {
    "test": "jest"
  },
  "jest": {
    "preset": "jest-expo",
    "transformIgnorePatterns": [
      "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg)"
    ]
  }
}
```

- [ ] **Step 3: Verificar que o Jest corre**

Run: `npm test -- --passWithNoTests`
Expected: `No tests found` + exit 0.

- [ ] **Step 4: Commit**

```powershell
git add fitness-app/package.json fitness-app/package-lock.json
git commit -m "chore: configurar jest-expo"
```

---

### Task 3: Script de preparação de dados (TDD)

**Files:**
- Create: `fitness-app/scripts/prepare-data.js`
- Create: `fitness-app/scripts/__tests__/prepare-data.test.js`
- Create (gerado): `fitness-app/assets/data/exercises.json`

- [ ] **Step 1: Escrever os testes (falham primeiro)**

`fitness-app/scripts/__tests__/prepare-data.test.js`:

```js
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
```

- [ ] **Step 2: Correr os testes e confirmar que falham**

Run: `npm test`
Expected: FAIL — `Cannot find module '../prepare-data'`.

- [ ] **Step 3: Implementar o script**

`fitness-app/scripts/prepare-data.js`:

```js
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
```

- [ ] **Step 4: Correr os testes e confirmar que passam**

Run: `npm test`
Expected: PASS — 5 testes verdes.

- [ ] **Step 5: Gerar o JSON reduzido**

Run (dentro de `fitness-app/`): `node scripts/prepare-data.js`
Expected: `OK: 1324 exercícios escritos em assets/data/exercises.json`. O ficheiro deve ter ~1.5–2.5 MB (vs 9.8 MB do original).

- [ ] **Step 6: Commit** (o JSON gerado é commitado — é necessário para o bundle)

```powershell
git add fitness-app/scripts fitness-app/assets/data/exercises.json
git commit -m "feat: script de preparação de dados + JSON reduzido (1324 exercícios, EN)"
```

---

### Task 4: Tipos e lógica de pesquisa (TDD)

**Files:**
- Create: `fitness-app/lib/types.ts`
- Create: `fitness-app/lib/search.ts`
- Create: `fitness-app/lib/__tests__/search.test.ts`

- [ ] **Step 1: Criar a interface Exercise**

`fitness-app/lib/types.ts`:

```typescript
export interface Exercise {
  id: string;
  name: string;
  category: string;        // parte do corpo (10 valores, ex: "chest", "upper legs")
  equipment: string;       // 28 valores (ex: "barbell", "body weight")
  target: string;          // músculo-alvo (ex: "abs", "pectorals")
  secondaryMuscles: string[];
  steps: string[];         // instruções passo-a-passo em inglês
}
```

- [ ] **Step 2: Escrever os testes (falham primeiro)**

`fitness-app/lib/__tests__/search.test.ts`:

```typescript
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
```

- [ ] **Step 3: Correr os testes e confirmar que falham**

Run: `npm test`
Expected: FAIL — `Cannot find module '../search'`.

- [ ] **Step 4: Implementar `lib/search.ts`**

```typescript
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
```

- [ ] **Step 5: Correr os testes e confirmar que passam**

Run: `npm test`
Expected: PASS — todos os testes (prepare-data + search) verdes.

- [ ] **Step 6: Commit**

```powershell
git add fitness-app/lib
git commit -m "feat: tipos e lógica de pesquisa/filtros com testes"
```

---

### Task 5: Labels PT e cores por categoria (TDD)

**Files:**
- Create: `fitness-app/lib/labels.ts`
- Create: `fitness-app/lib/__tests__/labels.test.ts`

- [ ] **Step 1: Escrever os testes (falham primeiro)**

`fitness-app/lib/__tests__/labels.test.ts`:

```typescript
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
```

- [ ] **Step 2: Correr os testes e confirmar que falham**

Run: `npm test`
Expected: FAIL — `Cannot find module '../labels'`.

- [ ] **Step 3: Implementar `lib/labels.ts`**

```typescript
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
```

- [ ] **Step 4: Correr os testes e confirmar que passam**

Run: `npm test`
Expected: PASS — todos verdes.

- [ ] **Step 5: Commit**

```powershell
git add fitness-app/lib
git commit -m "feat: labels PT e cores por grupo muscular"
```

---

### Task 6: Loader de dados e contexto de favoritos

**Files:**
- Create: `fitness-app/lib/data.ts`
- Create: `fitness-app/lib/favorites.tsx`
- Modify: `fitness-app/tsconfig.json` (garantir resolveJsonModule)

- [ ] **Step 1: Instalar o AsyncStorage**

Run (dentro de `fitness-app/`): `npx expo install @react-native-async-storage/async-storage`
Expected: instalado sem erros.

- [ ] **Step 2: Garantir `resolveJsonModule` no tsconfig**

Abrir `fitness-app/tsconfig.json`. Se `compilerOptions.resolveJsonModule` não estiver definido (nem herdado de `expo/tsconfig.base`), adicionar:

```json
{
  "compilerOptions": {
    "resolveJsonModule": true
  }
}
```

(Nota: o tsconfig base do Expo normalmente já o ativa — neste caso não mexer.)

- [ ] **Step 3: Criar `lib/data.ts`**

```typescript
import rawData from "../assets/data/exercises.json";
import { Exercise } from "./types";

export const EXERCISES = rawData as Exercise[];

export function getExerciseById(id: string): Exercise | undefined {
  return EXERCISES.find((ex) => ex.id === id);
}
```

- [ ] **Step 4: Criar `lib/favorites.tsx`**

```tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext, useCallback, useContext, useEffect, useState,
} from "react";

const STORAGE_KEY = "favorites";

interface FavoritesValue {
  ids: string[];
  isFavorite: (id: string) => boolean;
  toggle: (id: string) => void;
}

const FavoritesContext = createContext<FavoritesValue | null>(null);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((json) => {
        if (json) setIds(JSON.parse(json));
      })
      .catch(() => {
        // leitura falhou: assumir sem favoritos, nunca crashar
      });
  }, []);

  const toggle = useCallback((id: string) => {
    setIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {
        // escrita falhou: estado em memória mantém-se nesta sessão
      });
      return next;
    });
  }, []);

  const isFavorite = useCallback((id: string) => ids.includes(id), [ids]);

  return (
    <FavoritesContext.Provider value={{ ids, isFavorite, toggle }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error("useFavorites deve ser usado dentro de FavoritesProvider");
  }
  return ctx;
}
```

- [ ] **Step 5: Verificar compilação e testes**

Run: `npx tsc --noEmit; npm test`
Expected: sem erros TypeScript; testes todos verdes.

- [ ] **Step 6: Commit**

```powershell
git add fitness-app/lib fitness-app/package.json fitness-app/package-lock.json fitness-app/tsconfig.json
git commit -m "feat: loader de dados embutidos e contexto de favoritos com AsyncStorage"
```

---

### Task 7: Componentes ExerciseCard e FilterChips

**Files:**
- Create: `fitness-app/components/ExerciseCard.tsx`
- Create: `fitness-app/components/FilterChips.tsx`

- [ ] **Step 1: Criar `components/ExerciseCard.tsx`**

```tsx
import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { categoryColor, categoryLabel, equipmentLabel } from "../lib/labels";
import { Exercise } from "../lib/types";

export function ExerciseCard({ exercise }: { exercise: Exercise }) {
  return (
    <Link href={{ pathname: "/exercise/[id]", params: { id: exercise.id } }} asChild>
      <Pressable style={styles.card} android_ripple={{ color: "#E5E7EB" }}>
        <View
          style={[styles.dot, { backgroundColor: categoryColor(exercise.category) }]}
        />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {exercise.name}
          </Text>
          <Text style={styles.meta}>
            {categoryLabel(exercise.category)} · {equipmentLabel(exercise.equipment)}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    elevation: 1,
  },
  dot: { width: 14, height: 14, borderRadius: 7, marginRight: 12 },
  info: { flex: 1 },
  name: { fontSize: 16, fontWeight: "600", textTransform: "capitalize", color: "#111827" },
  meta: { fontSize: 13, color: "#6B7280", marginTop: 2 },
});
```

- [ ] **Step 2: Criar `components/FilterChips.tsx`**

```tsx
import { Pressable, ScrollView, StyleSheet, Text } from "react-native";

interface Props {
  options: string[];
  selected: string | null;
  onSelect: (value: string | null) => void;
  labelFor?: (value: string) => string;
}

export function FilterChips({ options, selected, onSelect, labelFor = (v) => v }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {options.map((option) => {
        const active = option === selected;
        return (
          <Pressable
            key={option}
            onPress={() => onSelect(active ? null : option)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.text, active && styles.textActive]}>
              {labelFor(option)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 4, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  chipActive: { backgroundColor: "#111827", borderColor: "#111827" },
  text: { fontSize: 13, color: "#374151" },
  textActive: { color: "#FFFFFF", fontWeight: "600" },
});
```

- [ ] **Step 3: Verificar compilação**

Run: `npx tsc --noEmit`
Expected: sem erros. (Nota: o href do Link só valida rotas depois de a rota `exercise/[id]` existir — se der erro de tipo de rota, ignorar até à Task 9, ou usar `href={`/exercise/${exercise.id}` as any}` temporariamente e remover o `as any` na Task 9.)

- [ ] **Step 4: Commit**

```powershell
git add fitness-app/components
git commit -m "feat: componentes ExerciseCard e FilterChips"
```

---

### Task 8: Navegação (tabs) e ecrã Biblioteca

**Files:**
- Modify/Create: `fitness-app/app/_layout.tsx`
- Create: `fitness-app/app/(tabs)/_layout.tsx`
- Create: `fitness-app/app/(tabs)/index.tsx`
- Create: `fitness-app/app/(tabs)/favorites.tsx` (placeholder mínimo, completo na Task 10)
- Delete: `fitness-app/app/index.tsx` (do reset-project; substituído pelas tabs)

- [ ] **Step 1: Substituir `app/_layout.tsx`** (stack raiz com FavoritesProvider)

```tsx
import { Stack } from "expo-router";
import { FavoritesProvider } from "../lib/favorites";

export default function RootLayout() {
  return (
    <FavoritesProvider>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </FavoritesProvider>
  );
}
```

- [ ] **Step 2: Apagar `app/index.tsx`** (a rota inicial passa a ser `(tabs)/index.tsx`)

Run: `Remove-Item app/index.tsx`

- [ ] **Step 3: Criar `app/(tabs)/_layout.tsx`**

```tsx
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: "#111827" }}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Biblioteca",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="barbell-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          title: "Favoritos",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="heart-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
```

- [ ] **Step 4: Criar `app/(tabs)/favorites.tsx`** (placeholder para a tab existir; ecrã real na Task 10)

```tsx
import { Text, View } from "react-native";

export default function FavoritesScreen() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <Text>Favoritos — em construção</Text>
    </View>
  );
}
```

- [ ] **Step 5: Criar `app/(tabs)/index.tsx`** (ecrã Biblioteca)

```tsx
import { useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { ExerciseCard } from "../../components/ExerciseCard";
import { FilterChips } from "../../components/FilterChips";
import { EXERCISES } from "../../lib/data";
import { categoryLabel, equipmentLabel } from "../../lib/labels";
import { filterExercises, uniqueValues } from "../../lib/search";

export default function LibraryScreen() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [equipment, setEquipment] = useState<string | null>(null);

  const categories = useMemo(() => uniqueValues(EXERCISES, "category"), []);
  const equipments = useMemo(() => uniqueValues(EXERCISES, "equipment"), []);
  const results = useMemo(
    () => filterExercises(EXERCISES, { query, category, equipment }),
    [query, category, equipment]
  );

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.search}
        placeholder="Pesquisar exercício..."
        placeholderTextColor="#9CA3AF"
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
      />
      <FilterChips
        options={categories}
        selected={category}
        onSelect={setCategory}
        labelFor={categoryLabel}
      />
      <FilterChips
        options={equipments}
        selected={equipment}
        onSelect={setEquipment}
        labelFor={equipmentLabel}
      />
      <Text style={styles.count}>
        {results.length === 1 ? "1 exercício" : `${results.length} exercícios`}
      </Text>
      <FlatList
        data={results}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ExerciseCard exercise={item} />}
        initialNumToRender={12}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  search: {
    margin: 16,
    marginBottom: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    fontSize: 15,
    color: "#111827",
  },
  count: { marginHorizontal: 16, marginTop: 6, marginBottom: 2, fontSize: 12, color: "#6B7280" },
  listContent: { paddingBottom: 24 },
});
```

- [ ] **Step 6: Verificar compilação e testes**

Run: `npx tsc --noEmit; npm test`
Expected: sem erros; testes verdes.

- [ ] **Step 7: [CHECKPOINT COM O UTILIZADOR] Testar no telemóvel**

Run (dentro de `fitness-app/`): `npx expo start` (em background)
Pedir ao utilizador para: instalar a app **Expo Go** da Play Store, ligar o telemóvel ao mesmo Wi-Fi do PC, abrir o Expo Go e ler o QR code do terminal.
Verificar: abre na tab Biblioteca com a lista dos 1324 exercícios; pesquisar "push" reduz a lista; tocar num chip de categoria filtra; tocar novamente limpa o filtro; a tab Favoritos mostra o placeholder.

- [ ] **Step 8: Commit**

```powershell
git add fitness-app/app
git commit -m "feat: navegação por tabs e ecrã Biblioteca com pesquisa e filtros"
```

---

### Task 9: Ecrã de Detalhe

**Files:**
- Create: `fitness-app/app/exercise/[id].tsx`
- Modify: `fitness-app/app/_layout.tsx` (registar o ecrã no stack)

- [ ] **Step 1: Atualizar `app/_layout.tsx`** (adicionar o ecrã de detalhe ao stack)

```tsx
import { Stack } from "expo-router";
import { FavoritesProvider } from "../lib/favorites";

export default function RootLayout() {
  return (
    <FavoritesProvider>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="exercise/[id]" options={{ title: "" }} />
      </Stack>
    </FavoritesProvider>
  );
}
```

- [ ] **Step 2: Criar `app/exercise/[id].tsx`**

```tsx
import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { getExerciseById } from "../../lib/data";
import { useFavorites } from "../../lib/favorites";
import { categoryColor, categoryLabel, equipmentLabel } from "../../lib/labels";

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = getExerciseById(id ?? "");
  const { isFavorite, toggle } = useFavorites();

  if (!exercise) {
    return (
      <View style={styles.notFound}>
        <Text>Exercício não encontrado.</Text>
      </View>
    );
  }

  const fav = isFavorite(exercise.id);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={() => toggle(exercise.id)} hitSlop={12}>
              <Ionicons
                name={fav ? "heart" : "heart-outline"}
                size={26}
                color={fav ? "#DC2626" : "#111827"}
              />
            </Pressable>
          ),
        }}
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.name}>{exercise.name}</Text>

        <View style={styles.tags}>
          <View style={[styles.tag, { backgroundColor: categoryColor(exercise.category) }]}>
            <Text style={styles.tagTextLight}>{categoryLabel(exercise.category)}</Text>
          </View>
          <View style={styles.tagOutline}>
            <Text style={styles.tagText}>Alvo: {exercise.target}</Text>
          </View>
          <View style={styles.tagOutline}>
            <Text style={styles.tagText}>{equipmentLabel(exercise.equipment)}</Text>
          </View>
        </View>

        {exercise.secondaryMuscles.length > 0 && (
          <Text style={styles.secondary}>
            Músculos secundários: {exercise.secondaryMuscles.join(", ")}
          </Text>
        )}

        <Text style={styles.sectionTitle}>Instruções</Text>
        {exercise.steps.map((step, index) => (
          <View key={index} style={styles.stepRow}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>{index + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  content: { padding: 16, paddingBottom: 40 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
  name: {
    fontSize: 22,
    fontWeight: "700",
    textTransform: "capitalize",
    color: "#111827",
    marginBottom: 12,
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  tag: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  tagOutline: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
  },
  tagText: { fontSize: 13, color: "#374151", textTransform: "capitalize" },
  tagTextLight: { fontSize: 13, color: "#FFFFFF", fontWeight: "600" },
  secondary: { fontSize: 13, color: "#6B7280", marginBottom: 16, textTransform: "capitalize" },
  sectionTitle: { fontSize: 17, fontWeight: "700", color: "#111827", marginBottom: 10 },
  stepRow: { flexDirection: "row", marginBottom: 12, gap: 10 },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#111827",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumberText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  stepText: { flex: 1, fontSize: 15, lineHeight: 22, color: "#374151" },
});
```

- [ ] **Step 3: Remover o `as any` temporário do ExerciseCard** (se foi usado na Task 7)

Confirmar que `components/ExerciseCard.tsx` usa
`href={{ pathname: "/exercise/[id]", params: { id: exercise.id } }}` sem `as any`.

- [ ] **Step 4: Verificar compilação e testes**

Run: `npx tsc --noEmit; npm test`
Expected: sem erros; testes verdes.

- [ ] **Step 5: [CHECKPOINT COM O UTILIZADOR] Testar no telemóvel**

Verificar: tocar num exercício abre o detalhe; vêem-se nome, tags coloridas, músculos secundários e passos numerados; o coração no header alterna entre contorno e preenchido a vermelho; voltar atrás funciona.

- [ ] **Step 6: Commit**

```powershell
git add fitness-app/app fitness-app/components
git commit -m "feat: ecrã de detalhe com instruções passo-a-passo e toggle de favorito"
```

---

### Task 10: Ecrã de Favoritos

**Files:**
- Modify: `fitness-app/app/(tabs)/favorites.tsx` (substituir o placeholder)

- [ ] **Step 1: Substituir `app/(tabs)/favorites.tsx`**

```tsx
import { useMemo } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { ExerciseCard } from "../../components/ExerciseCard";
import { EXERCISES } from "../../lib/data";
import { useFavorites } from "../../lib/favorites";

export default function FavoritesScreen() {
  const { ids } = useFavorites();
  const favorites = useMemo(
    () => EXERCISES.filter((ex) => ids.includes(ex.id)),
    [ids]
  );

  if (favorites.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyTitle}>Sem favoritos</Text>
        <Text style={styles.emptyText}>
          Toca no coração no ecrã de um exercício para o guardares aqui.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.list}
      data={favorites}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => <ExerciseCard exercise={item} />}
      contentContainerStyle={styles.listContent}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: "#F9FAFB" },
  listContent: { paddingVertical: 8, paddingBottom: 24 },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: "#F9FAFB",
  },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: "#111827", marginBottom: 8 },
  emptyText: { fontSize: 14, color: "#6B7280", textAlign: "center", lineHeight: 20 },
});
```

- [ ] **Step 2: Verificar compilação e testes**

Run: `npx tsc --noEmit; npm test`
Expected: sem erros; testes verdes.

- [ ] **Step 3: [CHECKPOINT COM O UTILIZADOR] Testar no telemóvel**

Verificar: sem favoritos, a tab mostra o estado vazio; marcar um favorito no detalhe → aparece na tab Favoritos; desmarcar → desaparece; fechar totalmente a app e reabrir → favoritos persistem; tocar num favorito abre o detalhe.

- [ ] **Step 4: Commit**

```powershell
git add fitness-app/app
git commit -m "feat: ecrã de favoritos com persistência"
```

---

### Task 11: Verificação final

**Files:** nenhum novo (correções pontuais se necessário)

- [ ] **Step 1: Suite completa**

Run (dentro de `fitness-app/`): `npm test; npx tsc --noEmit`
Expected: todos os testes verdes; zero erros TypeScript.

- [ ] **Step 2: [CHECKPOINT COM O UTILIZADOR] Checklist manual completa no Expo Go**

1. Lista inicial mostra "1324 exercícios".
2. Pesquisa "curl" → só resultados com curl no nome; limpar → volta ao total.
3. Filtro categoria "Peito" + equipamento "Barra" → subconjunto coerente; contagem atualiza.
4. Pesquisa sem resultados (ex: "zzzz") → "0 exercícios" e lista vazia sem crash.
5. Detalhe: passos numerados legíveis num exercício longo (ex: um deadlift).
6. Favoritos: marcar 2-3, reiniciar a app, confirmar persistência.
7. Scroll rápido da lista completa sem travar visivelmente.

- [ ] **Step 3: Corrigir problemas encontrados e commit final**

```powershell
git add -A
git commit -m "chore: ajustes finais da v1 da biblioteca de exercícios"
```

(Se não houver alterações, não commitar.)
