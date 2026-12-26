import { readBlob } from './files.js';

/**
 * Показ PDF и Word (.docx) картинкой прямо в приложении. Тяжёлые библиотеки
 * подгружаются только тогда, когда такой файл действительно есть.
 */

const MAX_THUMB_BYTES = 15 * 1024 * 1024;

export function previewType(page) {
  const name = `${page?.name || ''} ${page?.fileId || ''}`.toLowerCase();
  if (/\.pdf(\s|$)/.test(name)) return 'pdf';
  if (/\.docx(\s|$)/.test(name)) return 'docx';
  return null;
}

/** Расширение файла — для подписи на карточке. */
export function fileExt(page) {
  return String(page?.name || page?.fileId || '').split('.').pop().toUpperCase().slice(0, 4);
}

/** Что лежит внутри, судя по первым байтам: расширение бывает неправильным. */
export function sniffType(bytes) {
  const head = String.fromCharCode(...bytes.slice(0, 4));
  if (head === '%PDF') return 'pdf';
  if (head === 'PK\u0003\u0004') return 'docx';
  if (head === '\u00d0\u00cf\u0011\u00e0') return 'msdoc'; // старый формат Word
  return null;
}

/** previewType, а для «.doc» и файлов без расширения — ещё и по содержимому. */
export async function detectType(page) {
  const byName = previewType(page);
  if (byName || !['DOC', 'BIN', ''].includes(fileExt(page))) return byName;
  try {
    const blob = await readBlob(page.fileId);
    return sniffType(new Uint8Array(await blob.slice(0, 4).arrayBuffer()));
  } catch {
    return null;
  }
}

async function pdfjs() {
  const lib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const worker = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
  lib.GlobalWorkerOptions.workerSrc = worker.default;
  return lib;
}

export async function openPdf(fileId) {
  const lib = await pdfjs();
  const data = new Uint8Array(await (await readBlob(fileId)).arrayBuffer());
  return lib.getDocument({ data, isEvalSupported: false }).promise;
}

export async function drawPage(pdf, number, width, canvas) {
  const page = await pdf.getPage(number);
  const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
}

let renderCount = 0;

/** Нарисовать .docx внутри element. Файл чужой, поэтому ссылки выключаются. */
export async function renderDocx(fileId, element) {
  const { renderAsync } = await import('docx-preview');
  const blob = await readBlob(fileId);
  renderCount += 1; // своё имя класса, чтобы стили двух файлов не смешались
  await renderAsync(blob, element, element, {
    className: `dx${renderCount}`,
    inWrapper: false,
    breakPages: true,
    renderAltChunks: false,
    useBase64URL: true,
  });
  element.querySelectorAll('a').forEach((a) => a.removeAttribute('href'));
}

/** Старый .doc. Ссылки и внешние картинки из чужого файла не работают. */
export async function renderMsDocFile(fileId, element) {
  const { parseMsDoc, renderMsDoc, sanitizeMsDocHtml } = await import('@file-viewer/doc');
  const buffer = await (await readBlob(fileId)).arrayBuffer();
  const rendered = renderMsDoc(parseMsDoc(buffer));
  const style = document.createElement('style');
  style.textContent = rendered.css;
  const sheet = document.createElement('section');
  sheet.className = 'msdoc-root msdoc-sheet';
  if (rendered.layoutPages?.length) sheet.classList.add('is-layout');
  sheet.append(sanitizeMsDocHtml(rendered.html, window));
  sheet.querySelectorAll('a').forEach((a) => a.removeAttribute('href'));
  element.replaceChildren(style, sheet);
}

const thumbs = new Map();
let queue = Promise.resolve();

/** Первая страница PDF маленькой картинкой. По одной, чтобы телефон не завис. */
export function pdfThumb(page) {
  if (page.size > MAX_THUMB_BYTES) return Promise.reject(new Error('too-big'));
  if (!thumbs.has(page.fileId)) {
    const job = queue.then(async () => {
      const pdf = await openPdf(page.fileId);
      const canvas = document.createElement('canvas');
      await drawPage(pdf, 1, 168, canvas);
      pdf.loadingTask.destroy();
      return canvas.toDataURL('image/jpeg', 0.8);
    });
    queue = job.catch(() => {});
    thumbs.set(page.fileId, job);
  }
  return thumbs.get(page.fileId);
}
