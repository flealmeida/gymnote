import type { CustomSplit } from './domain';

export const customSplitKey = (id: string) => `custom:${id}`;
export function splitOptions(builtins: string[], custom: CustomSplit[]) {
  return [...builtins.map(name => ({ key: name, name })), ...[...custom].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)).map(split => ({ key: customSplitKey(split.id), name: split.name }))];
}
export function validateCustomSplitName(value: string, builtins: string[], custom: CustomSplit[], editingId?: string): string {
  const name = value.trim();
  if (!name || name.length > 40) throw new Error('Choose a split name between 1 and 40 characters.');
  const folded = name.toLocaleLowerCase();
  if (builtins.some(item => item.toLocaleLowerCase() === folded) || custom.some(item => item.id !== editingId && item.name.toLocaleLowerCase() === folded)) throw new Error('You already have a split with this name. Choose another name.');
  return name;
}
