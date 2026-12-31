import { describe, it, expect } from 'vitest';
import {
  formatCardNumber, formatCardExpiry, cardExpiryDate, formatPhone, isPhoneValid,
  fieldsFromNotes, cardNote, filledFields, formKeys, hasExpiry,
} from '../fields.js';
import { noteValue } from '../clipboard.js';

describe('карты и реквизиты', () => {
  it('номер и срок карты', () => {
    expect(formatCardNumber('8600123456789012')).toBe('8600 1234 5678 9012');
    expect(noteValue('Номер карты: 8600 1234 5678 9012')).toBe('8600123456789012');
    expect(formatCardExpiry('0828')).toBe('08/28');
    expect(cardExpiryDate('02/28')).toBe('2028-02-29');
    expect(cardExpiryDate('13/28')).toBe(null);
  });

  it('телефон', () => {
    expect(formatPhone('998901234567')).toBe('+998 90 123 45 67');
    expect(formatPhone('+998 90 12')).toBe('+998 90 12');
    expect(formatPhone('+998 ')).toBe('');
    expect(isPhoneValid('+998 90 123 45 67')).toBe(true);
    expect(isPhoneValid('+998 90 12')).toBe(false);
    expect(isPhoneValid('')).toBe(true);
  });

  it('переносит заметки со скриншота в поля фирмы', () => {
    const notes = ['Tashkilot: "MITTI" MChJ', 'Manzil: Gulzor MFY, 8-uy', 'IFUT: 86900',
      'H/R (SUM): 20208000807583027001', 'H/R (USD): 20208840207583027002',
      'Bank: УРГАНЧ Ш.', 'Filial kodi: 01037', 'Просто заметка'];
    const r = fieldsFromNotes({ form: 'company' }, notes);
    expect(r.fields).toMatchObject({
      orgName: '"MITTI" MChJ', address: 'Gulzor MFY, 8-uy', ifut: '86900',
      accountSum: '20208000807583027001', accountUsd: '20208840207583027002', bank: 'УРГАНЧ Ш.', mfo: '01037',
    });
    expect(r.notes).toEqual(['Просто заметка']);
  });

  it('на карточке у фирмы видны все поля, у документа — номер и ПИНФЛ', () => {
    const t = (k) => k;
    expect(cardNote({ form: 'company', bank: 'B', mfo: '1' }, t)).toBe('fBank: B\nfMfo: 1');
    expect(cardNote({ number: 'AA', issuedBy: 'IIB' }, t)).toBe('fNumber: AA');
    // Заполненное раньше не пропадает, даже если у типа такого поля нет.
    expect(filledFields({ form: 'card', number: 'AA' })).toEqual([['number', 'AA']]);
  });

  it('у каждого типа свои поля', () => {
    const t = (k) => k;
    expect(formKeys({}, 'diploma')).toEqual(['number', 'school', 'speciality', 'issuedDate']);
    expect(formKeys({}, 'objectivka')).toEqual([]);
    expect(formKeys({}, 'company')).toContain('stir');
    expect(formKeys({ form: 'company' }, 'c_custom')).toContain('stir');
    expect(cardNote({ number: '123' }, t, 'inn')).toBe('fInnNumber: 123');
    expect(cardNote({ owner: 'A', pinfl: '1' }, t, 'ecp')).toBe('fOwner: A');
    expect(hasExpiry('passport')).toBe(true);
    expect(hasExpiry('diploma')).toBe(false);
    expect(hasExpiry('c_custom')).toBe(true);
  });
});
