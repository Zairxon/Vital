import { describe, it, expect } from 'vitest';
import { buildReminders } from '../reminders.js';
import { emptyDb, addPerson, addDocument } from '../model.js';

function db(expiryDate) {
  const d = addPerson(emptyDb(), { name: 'Алишер' });
  return addDocument(d, { personId: d.people[0].id, type: 'passport', title: 'Паспорт', expiryDate });
}
const NOW = new Date(2026, 0, 1, 12).getTime();

describe('напоминания', () => {
  it('за 90, 60, 30, 7 дней и в день окончания', () => {
    const list = buildReminders(db('2026-12-31'), 'ru', NOW);
    expect(list).toHaveLength(5);
    expect(list[0].title).toBe('Паспорт · Алишер');
    expect(list[4].at.getDate()).toBe(31);
  });
  it('прошедшие не планируются', () => {
    expect(buildReminders(db('2026-01-05'), 'ru', NOW)).toHaveLength(1);
    expect(buildReminders(db(null), 'ru', NOW)).toEqual([]);
  });
});
