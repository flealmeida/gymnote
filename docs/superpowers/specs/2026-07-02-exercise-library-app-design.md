# Design: Biblioteca de Exercícios (app Android)

**Data:** 2026-07-02
**Estado:** Aprovado pelo utilizador

## Objetivo

App móvel Android de consulta de exercícios de ginásio — uma biblioteca pesquisável
construída sobre o dataset local `exercises-dataset/data/exercises.json` (1.324
exercícios, ExerciseDB v1). Primeira versão focada em consulta: pesquisa, filtros,
detalhe e favoritos. Sem contas de utilizador, sem backend, sem tracking de treinos.

## Contexto e restrições

- Utilizador iniciante em programação — priorizar simplicidade e ferramentas com boa documentação.
- Teste em telemóvel Android físico (Android 8+), via Expo Go.
- O dataset não inclui media (imagens/GIFs) — a app não mostra imagens de exercícios na v1.
- O dataset não tem instruções em português (só EN/ES/IT/TR/RU/ZH). A v1 usa instruções em inglês; tradução PT fica para uma v2.
- Interface (labels, botões, ecrãs) em português.

## Stack

- **React Native + Expo**, TypeScript.
- **Expo Go** no telemóvel para desenvolvimento e teste (sem build nativo na v1).
- **expo-router** para navegação (tabs + stack).
- **AsyncStorage** (`@react-native-async-storage/async-storage`) para persistir favoritos.
- Sem backend: dados embutidos na app.

## Dados

### Pipeline de preparação (corre uma vez, no PC)

Script Node/TypeScript (`scripts/prepare-data.ts`) que:

1. Lê `exercises-dataset/data/exercises.json` (9,8 MB, 6 línguas).
2. Mantém por exercício: `id`, `name`, `category`, `equipment`, `target`,
   `secondary_muscles`, e apenas as instruções em inglês.
3. Usa `instruction_steps.en` (o dataset já traz as instruções divididas em passos —
   descoberto após a aprovação do design); split por frase de `instructions.en`
   serve apenas de fallback.
4. Escreve `assets/data/exercises.json` (~2 MB) que é embutido no bundle da app.

O ficheiro original nunca é alterado; o script é re-executável.

### Modelo em runtime

```typescript
interface Exercise {
  id: string;
  name: string;
  category: string;        // grupo muscular / parte do corpo (10 valores)
  equipment: string;
  target: string;          // músculo-alvo
  secondaryMuscles: string[];
  steps: string[];         // instruções divididas em passos
}
```

Carregado uma vez para memória no arranque (1.324 registos — filtragem em memória
é instantânea). Favoritos: array de `id` em AsyncStorage.

## Ecrãs e navegação

Duas tabs inferiores + um ecrã de detalhe em stack:

### 1. Biblioteca (tab)
- Barra de pesquisa por nome (case/acento-insensitive, filtragem live).
- Filtros em chips horizontais: grupo muscular (10 opções) e equipamento (~12 opções).
  Pesquisa e filtros combinam-se (AND).
- Lista virtualizada (FlatList) de cartões: nome, grupo muscular, equipamento,
  ícone/cor por grupo muscular (substitui a imagem em falta).
- Tocar num cartão abre o Detalhe.

### 2. Detalhe (stack, aberto a partir de qualquer lista)
- Nome, etiquetas: músculo-alvo, músculos secundários, equipamento, grupo muscular.
- Instruções passo-a-passo numeradas (inglês).
- Botão de coração (toggle favorito) no header.

### 3. Favoritos (tab)
- Mesma lista de cartões, filtrada aos ids favoritos.
- Estado vazio com mensagem a explicar como marcar favoritos.

## Componentes principais

- `ExerciseCard` — cartão de lista (partilhado por Biblioteca e Favoritos).
- `FilterChips` — linha de chips de filtro reutilizável.
- `useExercises()` — hook que expõe a lista, pesquisa e filtros (lógica pura por baixo).
- `useFavorites()` — hook que expõe ids favoritos + toggle, com persistência AsyncStorage.
- `lib/search.ts` — funções puras de pesquisa/filtro (testáveis sem React).

## Tratamento de erros

- Dados embutidos: sem rede, sem estados de loading remotos.
- Leitura de favoritos do AsyncStorage falha → assumir lista vazia, nunca crashar.
- Escrita de favoritos falha → manter estado em memória; sem retry complexo na v1.
- JSON preparado é validado pelo script na geração (campos obrigatórios presentes).

## Testes

- Testes unitários (Jest) para `lib/search.ts`: pesquisa por nome com acentos,
  filtro por categoria, filtro por equipamento, combinação de filtros.
- Teste do parser de passos no script de preparação (frases → passos).
- Verificação manual no Expo Go para UI/navegação.

## Fora de âmbito (v1)

- Imagens/GIFs de exercícios (media não incluído no dataset).
- Instruções em português (candidato a v2 — traduzir os 1.324 registos).
- Planos de treino, tracker de séries/reps, contas de utilizador, backend.
- Publicação na Play Store (v1 corre via Expo Go; build APK pode vir depois).
