import { load, save } from './storage';

/** A table of players saved under a name ("College gang", "Family"), so nobody retypes them. */
export interface SavedGroup {
  name: string;
  names: string[];
}

const GROUPS_KEY = 'mrwhite.groups.v1';
export const MAX_GROUP_NAME_LENGTH = 24;

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function loadGroups(): SavedGroup[] {
  const groups = load<unknown>(GROUPS_KEY, []);
  // Anything malformed in storage is dropped rather than crashing the screen.
  if (!Array.isArray(groups)) return [];
  return groups.filter(
    (g): g is SavedGroup =>
      typeof g?.name === 'string' && Array.isArray(g.names) && g.names.every((n: unknown) => typeof n === 'string'),
  );
}

export function saveGroups(groups: readonly SavedGroup[]): void {
  save(GROUPS_KEY, groups);
}

export function findGroup(groups: readonly SavedGroup[], name: string): SavedGroup | undefined {
  return groups.find((g) => sameName(g.name, name));
}

/** Saves a group first in the list; a group with the same name (any case) is replaced. */
export function upsertGroup(groups: readonly SavedGroup[], group: SavedGroup): SavedGroup[] {
  const saved = { name: group.name.trim(), names: [...group.names] };
  return [saved, ...groups.filter((g) => !sameName(g.name, saved.name))];
}

export function removeGroup(groups: readonly SavedGroup[], name: string): SavedGroup[] {
  return groups.filter((g) => !sameName(g.name, name));
}

/**
 * The saved group this table most likely came from: the one sharing the most players,
 * as long as they make up at least half of the larger of the two. Newest wins a tie.
 */
export function closestGroup(groups: readonly SavedGroup[], names: readonly string[]): SavedGroup | undefined {
  let best: SavedGroup | undefined;
  let bestShared = 0;
  for (const group of groups) {
    const shared = group.names.filter((n) => names.some((m) => sameName(n, m))).length;
    if (shared * 2 >= Math.max(group.names.length, names.length) && shared > bestShared) {
      best = group;
      bestShared = shared;
    }
  }
  return best;
}

/** Whether the table is exactly this group, in the same seating order. */
export function isSeated(group: SavedGroup, names: readonly string[]): boolean {
  return group.names.length === names.length && group.names.every((n, i) => n === names[i]);
}
