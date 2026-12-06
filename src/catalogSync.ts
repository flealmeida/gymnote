import type { Exercise } from './domain';

// Old versions put the split in the ID. Keep those IDs so logs and uploads remain linked.
function assetId(exercise: Exercise): string | undefined {
  return exercise.source_id ?? exercise.id.match(/^(?:glutes|push|pull|legs|arms|core|back|chest|shoulders|exercise)-(\d+)$/)?.[1];
}

export function reconcileCatalog(stored: Exercise[], supplied: Exercise[]): Exercise[] {
  const result = new Map(stored.map(exercise => [exercise.id, exercise]));
  const assets = new Map(stored.flatMap(exercise => {
    const source = assetId(exercise);
    return source ? [[source, exercise] as const] : [];
  }));
  const currentSources = new Set(supplied.map(assetId).filter(Boolean));
  for (const source of supplied) {
    const sourceId = assetId(source);
    const previous = result.get(source.id) ?? (sourceId ? assets.get(sourceId) : undefined);
    if (!previous) {
      result.set(source.id, { ...source, ...(sourceId ? { archived: false } : {}) });
      continue;
    }
    const image_url = previous.image_url.startsWith('upload:') ? previous.image_url : source.image_url;
    result.set(previous.id, sourceId ? {
      ...previous, image_url, source_id: sourceId, source_split: source.split, archived: false,
      split: previous.source_split === source.split ? previous.split : source.split,
    } : { ...previous, image_url });
  }
  // Missing assets leave the active catalog, but their logs remain available in calendar history.
  // An empty seed is also used for read-only loads and must not archive the whole catalog.
  if (currentSources.size) for (const exercise of result.values()) {
    const source = assetId(exercise);
    if (source && !currentSources.has(source)) result.set(exercise.id, { ...exercise, archived: true });
  }
  // Keep uploaded exercises reachable after retiring the old combined Push/Pull groups.
  const splits = new Set(supplied.map(exercise => exercise.split));
  const replacements: Record<string, string> = { Push: 'Chest', Pull: 'Back' };
  for (const exercise of result.values()) {
    const replacement = replacements[exercise.split];
    if (!assetId(exercise) && !splits.has(exercise.split) && splits.has(replacement)) {
      result.set(exercise.id, { ...exercise, split: replacement });
    }
  }
  return [...result.values()];
}
