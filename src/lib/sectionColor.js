import { DOC_TYPES } from './constants.js';

// Пары «тёмный / мягкий»: тёмный — шапка раздела и полоса, мягкий — фон.
// Палитры владельца: средиземноморская и «инфографика», слегка приглушённые.
// Цветов столько же, сколько встроенных разделов, — у каждого свой.
const PALETTE = [
  ['#34565C', '#E7E8E4'], // море
  ['#B45C3C', '#F6E9E1'], // терракота
  ['#7A7748', '#EFECE2'], // олива
  ['#C68E3F', '#F8EFE1'], // охра
  ['#414B86', '#E8E7E9'], // индиго
  ['#3E7D55', '#E8EDE4'], // зелень
  ['#7E4A82', '#F0E7E9'], // слива
  ['#B56B3A', '#F6EBE0'], // глина
  ['#2A6C83', '#E5EBE9'], // лазурь
  ['#B5526F', '#F6E8E7'], // малиновый
  ['#6E5034', '#EEE7E0'], // кофе
  ['#45565F', '#E9E8E5'], // графит
];
const PINNED = ['#C68E3F', '#F8EFE1'];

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
