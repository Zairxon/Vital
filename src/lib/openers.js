import { Preferences } from '@capacitor/preferences';

/** Какое приложение пользователь выбрал для каждого расширения файла. */
const KEY = 'vital.openWith';

export function extOf(name) {
  const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? m[1] : '';
}

/** Электронный ключ и сертификаты: их не открывают, а отправляют или сохраняют. */
export function isKeyFile(name) {
  return ['pfx', 'p12', 'key', 'jks', 'cer', 'crt', 'pem'].includes(extOf(name));
}

async function readAll() {
  const { value } = await Preferences.get({ key: KEY });
  try { return JSON.parse(value) || {}; } catch { return {}; }
}

export async function getChoice(ext) {
  return (await readAll())[ext] || null;
}

export async function setChoice(ext, appId) {
  const all = await readAll();
  if (appId) all[ext] = appId;
  else delete all[ext];
  await Preferences.set({ key: KEY, value: JSON.stringify(all) });
}
