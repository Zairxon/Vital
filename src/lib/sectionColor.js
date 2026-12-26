import { DOC_TYPES } from './constants.js';

// Пары «тёмный / мягкий»: тёмный — шапка раздела и полоса, мягкий — фон.
const PALETTE = [
  ['#6F6C8E', '#EFEEF3'], // дымчатая сирень
  ['#8F7063', '#F3EEEB'], // пыльная терракота
  ['#5C786E', '#ECF1EF'], // шалфей
  ['#5E748A', '#ECF0F4'], // серо-голубой
  ['#68686F', '#EEEEF0'], // графит
  ['#837259', '#F2EFEA'], // песочно-коричневый
  ['#6C785C', '#EFF1EB'], // олива
  ['#846877', '#F3EDF1'], // пыльная роза
];
const PINNED = ['#7C7056', '#F2EFE7'];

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
