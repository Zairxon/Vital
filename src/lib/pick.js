import { isNative } from './platform.js';

/**
 * Выбор изображений. На телефоне — плагин камеры, в браузере — обычный
 * <input type="file">. Наружу в обоих случаях уходят Blob-ы, поэтому
 * остальной код про разницу не знает.
 */

function pickViaInput({ accept, multiple = false, capture = null }) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    if (capture) input.capture = capture;
    input.style.display = 'none';
    document.body.appendChild(input);

    input.onchange = () => {
      const files = Array.from(input.files || []);
      input.remove();
      resolve(files.map((f) => ({ blob: f, name: f.name, mime: f.type || 'application/octet-stream' })));
    };
    // Отмена в системном диалоге не вызывает onchange ни в одном браузере
    // одинаково — поэтому подчищаем элемент при возврате фокуса на окно.
    window.addEventListener('focus', () => setTimeout(() => input.remove(), 1000), { once: true });
    input.click();
  });
}

async function camera() {
  const { Camera, CameraResultType, CameraSource } = await import('@capacitor/camera');
  return { Camera, CameraResultType, CameraSource };
}

async function webPathToBlob(webPath) {
  const res = await fetch(webPath);
  return res.blob();
}

/** Снять камерой одну страницу. */
export async function takePhoto() {
  if (!isNative()) {
    return pickViaInput({ accept: 'image/*', capture: 'environment' });
  }
  const { Camera, CameraResultType, CameraSource } = await camera();
  const photo = await Camera.getPhoto({
    quality: 100, // без сжатия — документ должен остаться читаемым при увеличении
    allowEditing: false,
    resultType: CameraResultType.Uri,
    source: CameraSource.Camera,
    promptLabelHeader: 'Снимок документа',
  });
  const blob = await webPathToBlob(photo.webPath);
  return [{ blob, name: `photo.${photo.format || 'jpg'}`, mime: blob.type || 'image/jpeg' }];
}

/** Выбрать любые файлы с телефона: PDF, Word, ключ ЭЦП (.pfx) и другие. */
export async function pickFiles() {
  if (!isNative()) {
    return pickViaInput({ accept: '', multiple: true });
  }

  const { FilePicker } = await import('@capawesome/capacitor-file-picker');
  const result = await FilePicker.pickFiles({ readData: true });

  const out = [];
  for (const file of result.files || []) {
    const bytes = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0));
    const mime = file.mimeType || 'application/octet-stream';
    out.push({ blob: new Blob([bytes], { type: mime }), name: file.name, mime });
  }
  return out;
}

/** Выбрать один ZIP-файл — резервную копию для восстановления. */
export async function pickZipFile() {
  if (!isNative()) {
    const picked = await pickViaInput({ accept: '.zip,.vital,application/zip,application/x-zip-compressed,application/octet-stream' });
    return picked[0] || null;
  }

  const { FilePicker } = await import('@capawesome/capacitor-file-picker');
  const result = await FilePicker.pickFiles({ readData: true });
  const file = result.files?.[0];
  if (!file) return null;
  const bytes = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0));
  return { blob: new Blob([bytes], { type: 'application/zip' }), name: file.name, mime: 'application/zip' };
}

/**
 * Выбрать одно или несколько фото из галереи. Раньше использовался
 * `Camera.pickImages`, но тот плагин перекодирует каждое фото под заданное
 * качество — оригинал терялся. `FilePicker.pickImages` открывает тот же
 * системный выбор фото, но отдаёт исходные байты файла без перекодирования.
 */
export async function pickFromGallery() {
  if (!isNative()) {
    return pickViaInput({ accept: 'image/*', multiple: true });
  }

  const { FilePicker } = await import('@capawesome/capacitor-file-picker');
  const result = await FilePicker.pickImages({ multiple: true, readData: true });

  const out = [];
  for (const file of result.files || []) {
    const bytes = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0));
    const mime = file.mimeType || 'image/jpeg';
    out.push({ blob: new Blob([bytes], { type: mime }), name: file.name || 'photo.jpg', mime });
  }
  return out;
}

/**
 * Сканер документов Google (ML Kit): сам находит края, выравнивает и чистит
 * фон. Работает на телефоне; модуль сканера один раз скачивают сервисы Google.
 */
export async function scanPages() {
  const { DocumentScanner } = await import('@capacitor-mlkit/document-scanner');
  const { available } = await DocumentScanner.isGoogleDocumentScannerModuleAvailable();
  // Модуля ещё нет — просим скачать и всё равно пробуем открыть сканер.
  if (!available) await DocumentScanner.installGoogleDocumentScannerModule().catch(() => {});
  let result;
  try {
    result = await DocumentScanner.scanDocument({ galleryImportAllowed: true, resultFormats: 'JPEG', scannerMode: 'FULL' });
  } catch (e) {
    if (/cancel/i.test(String(e?.message))) return [];
    throw available ? e : new Error('scanner-installing');
  }
  const { Capacitor } = await import('@capacitor/core');
  const out = [];
  for (const [i, uri] of (result.scannedImages || []).entries()) {
    const blob = await webPathToBlob(Capacitor.convertFileSrc(uri));
    out.push({ blob, name: `scan-${i + 1}.jpg`, mime: 'image/jpeg' });
  }
  return out;
}
