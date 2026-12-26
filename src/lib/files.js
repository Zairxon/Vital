import { tr } from './strings.js';
import { newId } from './ids.js';
import { isNative, FILES_DIR, ROOT_DIR } from './platform.js';

/**
 * Байты документов. На телефоне — приватная папка приложения, в браузере —
 * IndexedDB. Наружу оба варианта выглядят одинаково, поэтому интерфейс
 * разрабатывается и проверяется без телефона.
 */

const DB_NAME = 'vital-files';
const STORE = 'blobs';
let webDbPromise = null;
const urlCache = new Map();

// ── Браузер: IndexedDB ────────────────────────────────────────────────

function webDb() {
  if (!webDbPromise) {
    webDbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return webDbPromise;
}

async function webTx(mode, run) {
  const db = await webDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = run(tx.objectStore(STORE));
    tx.onerror = () => reject(tx.error);
    if (req) {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    } else {
      tx.oncomplete = () => resolve();
    }
  });
}

// ── Телефон: Filesystem ───────────────────────────────────────────────

async function fs() {
  const { Filesystem, Directory } = await import('@capacitor/filesystem');
  return { Filesystem, Directory };
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64, mime) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: mime });
}

// ── Общий интерфейс ───────────────────────────────────────────────────

/** Расширение по mime-типу — файл на диске должен открываться и снаружи. */
export function extFor(mime, fallbackName = '') {
  const map = {
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic',
    'application/pdf': 'pdf',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  };
  if (map[mime]) return map[mime];
  const fromName = fallbackName.split('.').pop();
  return fromName && fromName.length <= 5 ? fromName.toLowerCase() : 'bin';
}

export async function saveBlob(blob, ext = 'jpg') {
  const fileId = `${newId('f')}.${ext}`;

  if (!isNative()) {
    await webTx('readwrite', (store) => store.put({ blob, size: blob.size, type: blob.type }, fileId));
    return fileId;
  }

  const { Filesystem, Directory } = await fs();
  await Filesystem.mkdir({ path: FILES_DIR, directory: Directory.Data, recursive: true }).catch(() => {});
  await Filesystem.writeFile({
    path: `${FILES_DIR}/${fileId}`,
    directory: Directory.Data,
    data: await blobToBase64(blob),
  });
  return fileId;
}

/**
 * Записать байты под уже существующим fileId — в отличие от saveBlob,
 * не придумывает новый id. Нужна только для восстановления из бэкапа,
 * где имена файлов должны совпасть с тем, что помнит db.json.
 */
export async function restoreBlob(fileId, blob) {
  if (!isNative()) {
    await webTx('readwrite', (store) => store.put({ blob, size: blob.size, type: blob.type }, fileId));
    return;
  }

  const { Filesystem, Directory } = await fs();
  await Filesystem.mkdir({ path: FILES_DIR, directory: Directory.Data, recursive: true }).catch(() => {});
  await Filesystem.writeFile({
    path: `${FILES_DIR}/${fileId}`,
    directory: Directory.Data,
    data: await blobToBase64(blob),
  });
}

export async function readBlob(fileId) {
  if (!isNative()) {
    const rec = await webTx('readonly', (store) => store.get(fileId));
    if (!rec) throw new Error('Файл не найден');
    return rec.blob;
  }

  const { Filesystem, Directory } = await fs();
  const res = await Filesystem.readFile({ path: `${FILES_DIR}/${fileId}`, directory: Directory.Data });
  return base64ToBlob(res.data, mimeFor(fileId));
}

function mimeFor(fileId) {
  const ext = fileId.split('.').pop().toLowerCase();
  const map = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic',
    pdf: 'application/pdf', doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    txt: 'text/plain', rtf: 'application/rtf', zip: 'application/zip',
    pfx: 'application/x-pkcs12', p12: 'application/x-pkcs12',
  };
  return map[ext] || 'application/octet-stream';
}

/** Адрес для <img src>. Бросает исключение, если файла нет. */
export async function getDisplayUrl(fileId) {
  if (urlCache.has(fileId)) return urlCache.get(fileId);

  let url;
  if (!isNative()) {
    url = URL.createObjectURL(await readBlob(fileId));
  } else {
    const { Filesystem, Directory } = await fs();
    const { uri } = await Filesystem.getUri({ path: `${FILES_DIR}/${fileId}`, directory: Directory.Data });
    url = globalThis.Capacitor.convertFileSrc(uri);
  }
  urlCache.set(fileId, url);
  return url;
}

/** Отсутствие файла не считается ошибкой — удаление должно быть идемпотентным. */
export async function deleteBlob(fileId) {
  if (!fileId) return;
  const cached = urlCache.get(fileId);
  if (cached && cached.startsWith('blob:')) URL.revokeObjectURL(cached);
  urlCache.delete(fileId);

  try {
    if (!isNative()) {
      await webTx('readwrite', (store) => store.delete(fileId));
      return;
    }
    const { Filesystem, Directory } = await fs();
    await Filesystem.deleteFile({ path: `${FILES_DIR}/${fileId}`, directory: Directory.Data });
  } catch {
    /* файла уже нет — это не ошибка */
  }
}

export async function deleteBlobs(fileIds = []) {
  for (const id of fileIds) await deleteBlob(id);
}

/** Сколько места занято — для экрана настроек. */
export async function storageStats() {
  if (!isNative()) {
    const db = await webDb();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => {
        const all = req.result || [];
        resolve({ count: all.length, bytes: all.reduce((sum, r) => sum + (r.size || 0), 0) });
      };
      req.onerror = () => resolve({ count: 0, bytes: 0 });
    });
  }

  try {
    const { Filesystem, Directory } = await fs();
    const res = await Filesystem.readdir({ path: FILES_DIR, directory: Directory.Data });
    const files = res.files || [];
    return { count: files.length, bytes: files.reduce((sum, f) => sum + (f.size || 0), 0) };
  } catch {
    return { count: 0, bytes: 0 };
  }
}

/**
 * Копия файла в кэше под настоящим именем — другое приложение должно видеть
 * «DS123.pfx», а не внутренний идентификатор. Фото оставляют внутреннее имя.
 */
async function namedUri(page) {
  const { Filesystem, Directory } = await fs();
  const original = page.kind !== 'image' && page.name ? page.name.replace(/[\\/:*?"<>|]/g, '_') : page.fileId;
  const folder = `share/${page.fileId.split('.')[0]}`;
  await Filesystem.mkdir({ path: folder, directory: Directory.Cache, recursive: true }).catch(() => {});
  const to = `${folder}/${original}`;
  await Filesystem.deleteFile({ path: to, directory: Directory.Cache }).catch(() => {});
  await Filesystem.copy({
    from: `${FILES_DIR}/${page.fileId}`, directory: Directory.Data, to, toDirectory: Directory.Cache,
  });
  const { uri } = await Filesystem.getUri({ path: to, directory: Directory.Cache });
  return uri;
}

async function openWithPlugin() {
  const { registerPlugin } = await import('@capacitor/core');
  return { plugin: globalThis.vitalOpenWith ||= registerPlugin('OpenWith') };
}

/**
 * Подготовить файл к открытию во внешнем приложении (Word, PDF-читалка).
 * На телефоне возвращает { target, apps }; в браузере просто скачивает.
 */
export async function prepareOpen(page) {
  if (!isNative()) {
    const url = await getDisplayUrl(page.fileId);
    const a = document.createElement('a');
    a.href = url;
    a.download = page.name || page.fileId;
    a.click();
    return null;
  }
  const target = { path: await namedUri(page), mime: mimeFor(page.fileId) };
  const { plugin } = await openWithPlugin();
  const { apps } = await plugin.listApps(target);
  return { target, apps };
}

export async function openInApp(target, appId) {
  const { plugin } = await openWithPlugin();
  await plugin.openWith({ ...target, appId });
}

/**
 * Отправить одну или несколько страниц через системное меню «Поделиться»
 * (Telegram, WhatsApp, почта, «Сохранить в файлы»). В браузере — Web Share API,
 * а если браузер его не умеет — скачивание файлов по одному.
 */
export async function shareFiles(pages, title = tr('documentWordOne')) {
  if (!pages.length) return;

  if (isNative()) {
    const uris = [];
    for (const page of pages) uris.push(await namedUri(page));
    const { Share } = await import('@capacitor/share');
    await Share.share({ title, files: uris, dialogTitle: tr('send') });
    return;
  }

  const files = [];
  for (const page of pages) {
    const blob = await readBlob(page.fileId);
    files.push(new File([blob], page.name || page.fileId, { type: blob.type }));
  }

  if (navigator.canShare?.({ files })) {
    await navigator.share({ title, files });
    return;
  }

  for (const file of files) {
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(url);
  }
}

/** Отправить текст (реквизиты) через «Поделиться»; в старом браузере — в буфер. */
export async function shareText(text, title) {
  if (isNative()) {
    const { Share } = await import('@capacitor/share');
    await Share.share({ title, text, dialogTitle: tr('send') });
    return;
  }
  if (navigator.share) await navigator.share({ title, text });
  else await navigator.clipboard.writeText(text);
}

/**
 * Отправить произвольный блоб (например, ZIP-бэкап), который не хранится
 * как fileId в базе документов. Отдельная функция от shareFiles — та
 * читает уже сохранённые файлы приложения по id, а бэкап существует
 * только в памяти на момент отправки.
 */
export async function shareBlob(blob, filename, title) {
  if (isNative()) {
    const { Filesystem, Directory } = await fs();
    await Filesystem.writeFile({
      path: filename, directory: Directory.Cache, data: await blobToBase64(blob),
    });
    const { uri } = await Filesystem.getUri({ path: filename, directory: Directory.Cache });
    const { Share } = await import('@capacitor/share');
    await Share.share({ title, files: [uri], dialogTitle: tr('saveBackup') });
    return;
  }

  const file = new File([blob], filename, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ title, files: [file] });
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} ${tr('unitB')}`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} ${tr('unitKB')}`;
  return `${(bytes / 1024 / 1024).toFixed(1)} ${tr('unitMB')}`;
}

export { ROOT_DIR };
