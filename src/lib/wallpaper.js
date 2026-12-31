// Свой фон приложения: картинка с этого телефона. Лежит отдельно от документов
// (IndexedDB) и в резервную копию не входит.
import { toJpeg } from './image.js';

const DIM_KEY = 'vital-wall-dim';
let url = '';

export const wallDim = () => localStorage.getItem(DIM_KEY) || '2';
export const hasWall = () => Boolean(url);

function store(mode, run) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('vital-wall', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('img');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('img', mode);
      const req = run(tx.objectStore('img'));
      tx.oncomplete = () => { open.result.close(); resolve(req.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
    };
  });
}

function paint(blob) {
  const root = document.documentElement;
  if (url) URL.revokeObjectURL(url);
  url = blob ? URL.createObjectURL(blob) : '';
  root.classList.toggle('has-wall', Boolean(blob));
  root.dataset.wall = wallDim();
  if (blob) root.style.setProperty('--wall', `url("${url}")`);
  else root.style.removeProperty('--wall');
}

export function setWallDim(value) {
  localStorage.setItem(DIM_KEY, value);
  document.documentElement.dataset.wall = value;
}

/** Большую фотографию уменьшаем: экрану хватает 1920 точек по длинной стороне. */
export async function setWall(file) {
  const { jpeg } = await toJpeg(file, 1920);
  const blob = new Blob([jpeg], { type: 'image/jpeg' });
  await store('readwrite', (s) => s.put(blob, 'bg'));
  paint(blob);
}

export async function resetWall() {
  await store('readwrite', (s) => s.delete('bg'));
  paint(null);
}

export function loadWall() {
  if (typeof indexedDB === 'undefined') return;
  store('readonly', (s) => s.get('bg')).then((blob) => { if (blob) paint(blob); }).catch(() => {});
}
