import { tr } from './strings.js';
/** Отдельные реквизиты документа. Все необязательные. */
export const FORMS = {
  doc: ['number', 'issuedBy', 'issuedDate', 'pinfl'],
  card: ['cardNumber', 'cardExpiry', 'cardHolder', 'cardAccount', 'mfo', 'phone'],
  company: ['orgName', 'address', 'ifut', 'stir', 'accountSum', 'accountUsd', 'bank', 'mfo', 'director', 'phone'],
};

/** Набор полей документа: обычный, банковская карта или реквизиты фирмы. */
export function formOf(fields) {
  return FORMS[fields?.form] ? fields.form : 'doc';
}

export function labelKey(key) {
  return `f${key[0].toUpperCase()}${key.slice(1)}`;
}

/** Только заполненные поля выбранного набора. */
export function filledFields(fields) {
  return FORMS[formOf(fields)].filter((k) => String(fields?.[k] || '').trim()).map((k) => [k, String(fields[k]).trim()]);
}

/**
 * Что видно прямо на карточке в списке (нажали — скопировали): у карты и
 * фирмы — все поля, у обычного документа только номер и ПИНФЛ.
 */
export function cardNote(fields, t) {
  if (formOf(fields) !== 'doc') return fieldsAsNote(fields, t);
  return fieldsAsNote({ number: fields?.number, pinfl: fields?.pinfl }, t);
}

/** Строки «Название: значение» — нажатие копирует только значение. */
export function fieldsAsNote(fields, t) {
  return filledFields(fields)
    .map(([k, v]) => `${t(labelKey(k))}: ${k === 'issuedDate' ? v.slice(0, 10).split('-').reverse().join('.') : v}`)
    .join('\n');
}

// ── Ввод ──────────────────────────────────────────────────────────────

export function formatCardNumber(value) {
  return String(value).replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatCardExpiry(value) {
  const d = String(value).replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

/** «ММ/ГГ» → последний день месяца (ГГГГ-ММ-ДД), чтобы напомнить о замене карты. */
export function cardExpiryDate(value) {
  const m = /^(\d{2})\/(\d{2})$/.exec(value || '');
  const month = m ? Number(m[1]) : 0;
  if (month < 1 || month > 12) return null;
  const year = 2000 + Number(m[2]);
  return `${year}-${m[1]}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}`;
}

/** +998 99 999 99 99; пустая строка, если цифр нет. */
export function formatPhone(value) {
  let d = String(value).replace(/\D/g, '');
  if (String(value).trim().startsWith('+998')) d = d.slice(3);
  if (d.length > 9 && d.startsWith('998')) d = d.slice(3);
  if (!d) return '';
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9), d.slice(9)].filter(Boolean);
  return `+998 ${parts.join(' ')}`;
}

export function isPhoneValid(value) {
  return !value || /^\+998 \d{2} \d{3} \d{2} \d{2}$/.test(value);
}

// ── Перенос из заметок ────────────────────────────────────────────────

const NOTE_LABELS = {
  company: {
    orgName: /^(tashkilot|ташкилот|организация|фирма|название)/i,
    address: /^(manzil|манзил|адрес)/i,
    ifut: /^(ifut|ифут|окэд|oked)/i,
    stir: /^(stir|стир|инн)/i,
    accountUsd: /(usd|доллар)/i,
    accountSum: /^(h\s*\/\s*r|х\s*\/\s*р|р\s*\/\s*с|расч)/i,
    bank: /^(bank|банк)/i,
    mfo: /^(filial|филиал|mfo|мфо)/i,
    director: /^(direktor|директор|rahbar|раҳбар|руководител)/i,
    phone: /^(tel|тел)/i,
  },
  card: {
    cardNumber: /^(karta|карта|номер карты)/i,
    cardHolder: /^(egasi|эгаси|владелец)/i,
    cardAccount: /^(h\s*\/\s*r|х\s*\/\s*р|р\s*\/\s*с|расч)/i,
    mfo: /^(mfo|мфо|filial|филиал)/i,
    phone: /^(tel|тел)/i,
  },
};

/**
 * Разложить строки «Название: значение» по пустым полям. Нераспознанные
 * строки остаются заметками, ничего не теряется.
 */
export function fieldsFromNotes(fields, notes) {
  const rules = Object.entries(NOTE_LABELS[formOf(fields)] || {});
  const next = { ...fields };
  const rest = notes.filter((line) => {
    const m = line.match(/^\s*([^:]+):\s*(.+)$/);
    const rule = m && rules.find(([key, re]) => !next[key] && re.test(m[1].trim()));
    if (!rule) return true;
    const value = m[2].trim();
    if (rule[0] === 'phone') {
      if (!isPhoneValid(formatPhone(value))) return true;
      next.phone = formatPhone(value);
    } else next[rule[0]] = rule[0] === 'cardNumber' ? formatCardNumber(value) : value;
    return false;
  });
  return { fields: next, notes: rest };
}

/**
 * Поле «Банк карты» убрано: название карты и банк — одно и то же. Уже
 * введённое значение не теряется: если в названии его нет, уходит в заметки.
 */
export function dropCardBank(doc) {
  if (doc?.fields?.cardBank === undefined) return doc;
  const { cardBank, ...fields } = doc.fields;
  const bank = String(cardBank).trim();
  const title = String(doc.title || '').toLowerCase();
  if (!bank || title.includes(bank.toLowerCase())) return { ...doc, fields };
  return { ...doc, fields, note: [doc.note, `${tr('cardBankNote')}: ${bank}`].filter(Boolean).join('\n') };
}
