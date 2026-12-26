import { DOC_TYPES } from './constants.js';

// Пары «тёмный / мягкий»: тёмный — шапка раздела и полоса, мягкий — фон.
// «True deep neutrals» с картинки владельца. Тёмный — шапка раздела,
// мягкий — светлые карточки в цвет слоновой кости с лёгким оттенком.
const PALETTE = [
  ['#A8692A', '#F3E7D8'], // camel
  ['#8A6450', '#F1E6DE'], // stone
  ['#5C1F20', '#F2E2DF'], // chestnut
  ['#6B3A1F', '#F2E5DB'], // hickory
  ['#5A3A2A', '#EFE4DC'], // warm taupe
  ['#4E2519', '#F1E3DD'], // cafe
  ['#3A3336', '#EAE6E6'], // smokey gray
  ['#44201A', '#F0E2DE'], // mocha
  ['#4A3A30', '#EDE5DF'], // mushroom
  ['#3D261B', '#EFE4DD'], // truffle
  ['#2C272C', '#E9E5E8'], // graphite
  ['#331B13', '#EEE3DE'], // espresso
];
const PINNED = ['#A8692A', '#F3E7D8'];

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
