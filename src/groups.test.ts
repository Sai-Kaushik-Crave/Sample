import { describe, expect, it } from 'vitest';
import { closestGroup, findGroup, isSeated, loadGroups, removeGroup, upsertGroup, type SavedGroup } from './groups';

const college: SavedGroup = { name: 'College gang', names: ['Riya', 'Arjun', 'Meera'] };
const family: SavedGroup = { name: 'Family', names: ['Mum', 'Dad', 'Sana', 'Dev'] };

describe('saved groups', () => {
  it('puts a newly saved group first', () => {
    expect(upsertGroup([family], college).map((g) => g.name)).toEqual(['College gang', 'Family']);
  });

  it('replaces a group with the same name, ignoring case and spaces', () => {
    const updated = upsertGroup([family, college], { name: ' college GANG ', names: ['Riya', 'Kabir'] });
    expect(updated).toEqual([{ name: 'college GANG', names: ['Riya', 'Kabir'] }, family]);
  });

  it('finds and removes groups by name, ignoring case', () => {
    expect(findGroup([college, family], 'family')).toBe(family);
    expect(removeGroup([college, family], 'FAMILY')).toEqual([college]);
  });

  it('knows when the table is exactly a group, seating order included', () => {
    expect(isSeated(college, ['Riya', 'Arjun', 'Meera'])).toBe(true);
    expect(isSeated(college, ['Arjun', 'Riya', 'Meera'])).toBe(false);
    expect(isSeated(college, ['Riya', 'Arjun'])).toBe(false);
  });

  it('suggests the group a table was seated from, even after edits', () => {
    expect(closestGroup([college, family], ['Dad', 'Mum', 'Sana', 'Dev', 'Kabir'])).toBe(family);
    expect(closestGroup([college, family], ['Riya', 'Meera', 'Zoya'])).toBe(college);
    expect(closestGroup([college, family], ['Riya', 'Zoya', 'Kabir', 'Isha'])).toBeUndefined();
  });

  it('loads nothing when storage is unavailable', () => {
    expect(loadGroups()).toEqual([]);
  });
});
