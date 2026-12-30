import { describe, expect, it } from 'vitest';
import { dropCardBank } from '../fields.js';

describe('dropCardBank', () => {
  it('банк из названия просто убирается', () => {
    expect(dropCardBank({ title: 'Uzcard Агробанк', fields: { form: 'card', cardBank: 'агробанк' } }))
      .toEqual({ title: 'Uzcard Агробанк', fields: { form: 'card' } });
  });
  it('другой банк не теряется', () => {
    const doc = dropCardBank({ title: 'Зарплатная', note: 'PIN в сейфе', fields: { cardBank: 'Agrobank' } });
    expect(doc.note).toContain('PIN в сейфе\n');
    expect(doc.note).toContain('Agrobank');
    expect(doc.fields).toEqual({});
  });
});
