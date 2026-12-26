import { useEffect, useRef, useState } from 'react';
import { detectType, drawPage, fileExt, openPdf, pdfThumb, previewType, renderDocx, renderMsDocFile } from '../lib/preview.js';
import { tr } from '../lib/strings.js';
import Icon from './Icon.jsx';

/** Тип для показа: сначала по имени, потом уточняется по содержимому. */
export function usePreviewType(page) {
  const [found, setFound] = useState(null);
  useEffect(() => {
    let cancelled = false;
    if (page) detectType(page).then((type) => !cancelled && setFound({ id: page.fileId, type }));
    return () => { cancelled = true; };
  }, [page?.fileId]);
  return previewType(page) || (found && found.id === page?.fileId ? found.type : null);
}

/**
 * Страницы файла на белых листах. Нажатие увеличивает и возвращает обратно,
 * увеличенный лист двигается пальцем.
 */
export function FilePages({ page, type, onFail }) {
  const host = useRef(null);
  const [ready, setReady] = useState(false);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let pdf = null;
    const box = host.current;
    box.textContent = '';
    setReady(false);
    setZoomed(false);
    const width = box.clientWidth;

    async function run() {
      if (type === 'pdf') {
        pdf = await openPdf(page.fileId);
        for (let n = 1; n <= pdf.numPages && !cancelled; n += 1) {
          const canvas = document.createElement('canvas');
          await drawPage(pdf, n, Math.min(width * (window.devicePixelRatio || 1) * 1.5, 1600), canvas);
          if (cancelled) return;
          box.appendChild(canvas);
          setReady(true);
        }
      } else {
        const sheet = document.createElement('div');
        await (type === 'msdoc' ? renderMsDocFile : renderDocx)(page.fileId, sheet);
        if (cancelled) return;
        box.appendChild(sheet);
        // Лист Word шире телефона — уменьшаем его по ширине экрана.
        const full = sheet.querySelector('section')?.offsetWidth;
        if (full) sheet.style.setProperty('--fit', Math.min(1, width / full));
        setReady(true);
      }
    }

    run().catch(() => !cancelled && onFail());
    return () => { cancelled = true; pdf?.loadingTask.destroy(); };
  }, [page.fileId]);

  return (
    <div className="file-pages">
      {!ready && <div className="file-pages-wait">{tr('loading')}</div>}
      <div ref={host} className={`file-sheets ${zoomed ? 'is-zoomed' : ''}`} onClick={() => setZoomed((z) => !z)} />
    </div>
  );
}

/** Маленькая первая страница на карточке документа. */
export function FileThumb({ page, className }) {
  const type = usePreviewType(page);
  const [url, setUrl] = useState(null);
  const [drawn, setDrawn] = useState(false);
  const mini = useRef(null);

  useEffect(() => {
    let cancelled = false;
    if (type === 'pdf') {
      pdfThumb(page).then((u) => !cancelled && setUrl(u)).catch(() => {});
    } else if ((type === 'docx' || type === 'msdoc') && !(page.size > 15 * 1024 * 1024)) {
      const sheet = document.createElement('div');
      (type === 'msdoc' ? renderMsDocFile : renderDocx)(page.fileId, sheet).then(() => {
        if (cancelled || !mini.current) return;
        mini.current.replaceChildren(sheet);
        const full = sheet.querySelector('section')?.offsetWidth;
        if (full) sheet.style.zoom = mini.current.clientWidth / full;
        setDrawn(true);
      }).catch(() => {});
    }
    return () => { cancelled = true; };
  }, [page.fileId, type]);

  if (url) return <img src={url} alt="" className={className} style={{ objectFit: 'cover', objectPosition: 'top' }} />;

  return (
    <div className={`${className} file-thumb`}>
      {!drawn && (
        <>
          <Icon name="file" size={22} />
          <span className="file-ext">{fileExt(page)}</span>
        </>
      )}
      {(type === 'docx' || type === 'msdoc') && <div ref={mini} className="file-thumb-mini" />}
    </div>
  );
}
