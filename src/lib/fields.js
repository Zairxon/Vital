/** Отдельные реквизиты документа. Все необязательные. */
export const FIELD_KEYS = ['number', 'issuedBy', 'issuedDate', 'pinfl'];
const LABELS = { number: 'fNumber', issuedBy: 'fIssuedBy', issuedDate: 'fIssuedDate', pinfl: 'fPinfl' };

/** Только заполненные поля; даты ГГГГ-ММ-ДД показываются как ДД.ММ.ГГГГ. */
export function filledFields(fields) {
  return FIELD_KEYS.filter((k) => String(fields?.[k] || '').trim()).map((k) => [k, String(fields[k]).trim()]);
}

/** Номер и ПИНФЛ прямо на карточке в списке: нажали — скопировали. */
export function cardNote(fields, t) {
  return fieldsAsNote({ number: fields?.number, pinfl: fields?.pinfl }, t);
}

/** Строки «Название: значение» — нажатие в просмотре копирует только значение. */
export function fieldsAsNote(fields, t) {
  return filledFields(fields)
    .map(([k, v]) => `${t(LABELS[k])}: ${k === 'issuedDate' ? v.slice(0, 10).split('-').reverse().join('.') : v}`)
    .join('\n');
}
