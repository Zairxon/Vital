import { describe, it, expect } from 'vitest';
import { groupByType, mainLayout } from '../search.js';
import { reorderMain } from '../model.js';

const db = { people: [{ id: 'p1' }], documents: [], customTypes: [], folders: [], typeNames: {} };
const docs = [
  { id: 'a', type: 'passport', order: 0 },
  { id: 'b', type: 'other', order: 1 },
  { id: 'c', type: 'other', order: 2, onMain: true },
];
const ids = (order) => mainLayout(groupByType(db, docs), docs, order).map((x) => x.id);

describe('главный экран человека', () => {
  it('вынесенный документ стоит вне отдела', () => {
    expect(ids()).toEqual(['doc:c', 'sec:passport', 'sec:other']);
    expect(groupByType(db, docs).find((g) => g.typeId === 'other').items.map((d) => d.id)).toEqual(['b']);
  });

  it('порядок отделов запоминается у человека', () => {
    const next = reorderMain(db, 'p1', ['sec:other', 'sec:passport', 'doc:c']);
    expect(ids(next.people[0].mainOrder)).toEqual(['sec:other', 'sec:passport', 'doc:c']);
  });
});
