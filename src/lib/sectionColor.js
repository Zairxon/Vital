import { DOC_TYPES } from './constants.js';

// Пары «тёмный / мягкий»: тёмный — шапка раздела и полоса, мягкий — фон.
const PALETTE = [
  ['#534AB7', '#EEEDFE'], // фиолетовый
  ['#B4481F', '#FAECE7'], // терракот
  ['#0F6E56', '#E1F5EE'], // изумруд
  ['#185FA5', '#E6F1FB'], // синий
  ['#4A4A52', '#EDEDF0'], // графит
  ['#854F0B', '#FAEEDA'], // янтарный
  ['#3B6D11', '#EAF3DE'], // зелёный
  ['#993556', '#FBEAF0'], // малиновый
];
const PINNED = ['#7A5B0E', '#F7EFD8'];

/** CSS-переменные цвета раздела — у одного раздела цвет всегда один и тот же. */
export function sectionColor(typeId) {
  let pair = PINNED;
  if (typeId !== '__pinned') {
    const index = DOC_TYPES.findIndex((type) => type.id === typeId);
    const n = index >= 0 ? index : [...String(typeId)].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    pair = PALETTE[n % PALETTE.length];
  }
  return { '--sec': pair[0], '--sec-soft': pair[1] };
}

/** Цвет человека — по порядку добавления, чтобы соседние карточки различались. */
export function personColor(db, personId) {
  const pair = PALETTE[Math.max(0, db.people.findIndex((p) => p.id === personId)) % PALETTE.length];
  return { '--sec': pair[0], '--sec-soft': pair[1] };
}
