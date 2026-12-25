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
