import DocIcon from '../components/DocIcon.jsx';
import { tr } from '../lib/strings.js';
import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useDb } from '../state/DbContext.jsx';
import { PAGE_KINDS } from '../lib/constants.js';
import { formatBytes, openInApp, prepareOpen, shareFiles } from '../lib/files.js';
import { extOf, getChoice, isKeyFile, setChoice } from '../lib/openers.js';
import { useI18n } from '../lib/i18n.jsx';
import MoveSheet from '../components/MoveSheet.jsx';
import OpenWithSheet from '../components/OpenWithSheet.jsx';
import CopyNotes from '../components/CopyNote.jsx';
import Icon from '../components/Icon.jsx';
import ZoomImage from '../components/ZoomImage.jsx';
import DocSheet from '../components/DocSheet.jsx';
import Sheet from '../components/Sheet.jsx';
import ExpiryBadge from '../components/ExpiryBadge.jsx';
import { FilePages, usePreviewType } from '../components/FilePreview.jsx';
import { detectType, fileExt } from '../lib/preview.js';
import { fieldsAsNote } from '../lib/fields.js';
import { buildPdf } from '../lib/pdf.js';
import { toJpeg } from '../lib/image.js';
import { readBlob, shareBlob, shareText } from '../lib/files.js';

export default function Viewer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { db, actions } = useDb();
  const [index, setIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const [openError, setOpenError] = useState(null);
  const [choosingShare, setChoosingShare] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [shareError, setShareError] = useState(null);

  const { t } = useI18n();
  const location = useLocation();
  const [chooser, setChooser] = useState(null); // { target, apps, ext }
  const [moving, setMoving] = useState(false);
  const [moved, setMoved] = useState(null);
  const autoOpened = useRef(false);
  const [broken, setBroken] = useState(null); // файл, который не удалось нарисовать

  const doc = db.documents.find((d) => d.id === id);

  // Нажали на документ в списке — файл открывается сразу. Пометка в истории
  // тут же стирается, чтобы после PIN или возврата не открывать повторно.
  useEffect(() => {
    if (!location.state?.autoOpen || autoOpened.current) return;
    autoOpened.current = true;
    navigate(location.pathname, { replace: true, state: null });
    const first = doc?.pages[0];
    if (first && first.kind !== PAGE_KINDS.IMAGE && !isKeyFile(first.name)) {
      detectType(first).then((type) => { if (!type) open(); });
    }
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(i + 1, (doc?.pages.length || 1) - 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(i - 1, 0));
      if (e.key === 'Escape') navigate(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doc, navigate]);

  const type = usePreviewType(doc?.pages[index]);

  if (!doc) return <Navigate to="/" replace />;

  const page = doc.pages[index];
  const total = doc.pages.length;
  const images = doc.pages.filter((p) => p.kind === PAGE_KINDS.IMAGE);

  function step(delta) {
    setIndex((i) => Math.min(Math.max(i + delta, 0), total - 1));
  }

  async function open(chooseAgain = false) {
    setOpenError(null);
    const current = doc.pages[index];
    try {
      const prepared = await prepareOpen(current);
      if (!prepared) return;
      const { target, apps } = prepared;
      const ext = extOf(current.name) || extOf(current.fileId);
      const saved = chooseAgain ? null : await getChoice(ext);
      if (saved && apps.some((a) => a.id === saved)) { await openInApp(target, saved); return; }
      if (!apps.length) { setOpenError(t('noApp')); return; }
      if (apps.length === 1) { await openInApp(target, apps[0].id); return; }
      setChooser({ target, apps, ext });
    } catch {
      setOpenError(t('openFailed'));
    }
  }

  async function pickApp(appId, remember) {
    const { target, ext } = chooser;
    setChooser(null);
    try {
      await setChoice(ext, remember ? appId : null);
      await openInApp(target, appId);
    } catch {
      setOpenError(t('openFailed'));
    }
  }

  function move(patch, where) {
    const target = patch.personId
      ? { ...patch, order: db.documents.filter((d) => d.personId === patch.personId).length }
      : patch;
    actions.updateDocument(doc.id, target);
    setMoving(false);
    setMoved(where);
  }

  const fieldsText = fieldsAsNote(doc.fields, t, doc.type);

  /** Реквизиты сообщением — чтобы отправить без фото. */
  async function shareAsText() {
    setChoosingShare(false);
    setShareError(null);
    try {
      await shareText([doc.title, fieldsText, doc.note].filter(Boolean).join('\n'), doc.title);
    } catch (e) {
      if (e?.name !== 'AbortError' && !/cancel/i.test(String(e?.message))) setShareError(tr('sendFail'));
    }
  }

  function share() {
    if (!total) { shareAsText(); return; }
    if (fieldsText) { setChoosingShare(true); return; }
    if (total > 1 || images.length) { setChoosingShare(true); return; }
    doShare([page]);
  }

  async function sharePdf() {
    setChoosingShare(false);
    setShareError(null);
    setShareBusy(true);
    try {
      const jpegs = [];
      for (const p of images) jpegs.push(await toJpeg(await readBlob(p.fileId)));
      const name = doc.title.replace(/[\\/:*?"<>|]/g, ' ').trim() || 'document';
      await shareBlob(new Blob([buildPdf(jpegs)], { type: 'application/pdf' }), `${name}.pdf`, doc.title);
    } catch (e) {
      if (e?.name !== 'AbortError' && !/cancel/i.test(String(e?.message))) setShareError(t('pdfFail'));
    } finally {
      setShareBusy(false);
    }
  }

  async function doShare(list) {
    setChoosingShare(false);
    setShareError(null);
    setShareBusy(true);
    try {
      await shareFiles(list, doc.title);
    } catch (e) {
      // Отмену в системном листе «Поделиться» пользователь видит сам —
      // показывать ошибку в этом случае не нужно.
      if (e?.name !== 'AbortError') {
        setShareError(tr('sendFail'));
      }
    } finally {
      setShareBusy(false);
    }
  }

  return (
    <div className="viewer">
      <div className="viewer-top">
        <button className="icon-btn" style={{ color: '#fff' }} onClick={() => navigate(-1)} aria-label={tr('back')}>
          <Icon name="back" />
        </button>
        <div className="viewer-counter">
          {doc.title}
          {total > 1 && <div style={{ opacity: .7, fontSize: 'var(--text-xs)' }}>{index + 1} / {total}</div>}
          <ExpiryBadge expiryDate={doc.expiryDate} style={{ textAlign: 'center' }} />
        </div>
        <button
          className={`icon-btn ${doc.pinned ? 'is-active' : ''}`}
          style={{ color: doc.pinned ? 'var(--accent)' : '#fff' }}
          onClick={() => actions.togglePin(doc.id)}
          aria-label={doc.pinned ? tr('unpin') : tr('pin')}
        >
          <Icon name="star" filled={doc.pinned} />
        </button>
      </div>

      {fieldsText && <CopyNotes note={fieldsText} className={`viewer-note ${total ? '' : 'is-only'}`} />}

      {doc.note && (
        <CopyNotes note={doc.note} className="viewer-note"
          onReorder={(note) => actions.updateDocument(doc.id, { note })} />
      )}

      <div className="viewer-stage">
        {!page ? (fieldsText || doc.note ? null : (
          <div className="viewer-external">
            <Icon name="file" size={40} />
            <div>{tr('noPagesText')}</div>
          </div>
        )) : page.kind === PAGE_KINDS.IMAGE ? (
          <ZoomImage key={page.fileId} fileId={page.fileId} alt={doc.title} onSwipe={step} />
        ) : type && broken !== page.fileId ? (
          <>
            <FilePages key={`${page.fileId}-${type}`} page={page} type={type} onFail={() => setBroken(page.fileId)} />
            <button className="btn btn-primary btn-sm file-open" onClick={() => open(true)}>{t('openOther')}</button>
          </>
        ) : (
          <div className="viewer-external">
            <Icon name="file" size={44} />
            <div>
              <div style={{ fontWeight: 600 }}>{page.name}</div>
              <div style={{ opacity: .7, fontSize: 'var(--text-sm)' }}>{formatBytes(page.size || 0)}</div>
            </div>
            {fileExt(page) === 'DOC' && <div style={{ fontSize: 'var(--text-sm)', opacity: .8 }}>{t('oldDocHint')}</div>}
            {isKeyFile(page.name) ? (
              <div style={{ fontSize: 'var(--text-sm)', opacity: .8 }}>{t('keyHint')}</div>
            ) : (
              <>
                <button className="btn btn-primary" onClick={() => open()}>{t('openFile')}</button>
                <button className="btn btn-ghost btn-sm" onClick={() => open(true)}>{t('openOther')}</button>
              </>
            )}
            {openError && <div style={{ fontSize: 'var(--text-sm)', color: '#E08B72' }}>{openError}</div>}
          </div>
        )}

        {total > 1 && (
          <>
            <NavArrow side="left" disabled={index === 0} onClick={() => step(-1)} />
            <NavArrow side="right" disabled={index === total - 1} onClick={() => step(1)} />
          </>
        )}
      </div>

      {openError && page && type && (
        <div className="banner" style={{ margin: 'var(--space-2) var(--space-4) 0', background: 'rgba(180,82,42,.25)' }}>{openError}</div>
      )}

      {moved && (
        <div className="banner" style={{ margin: 'var(--space-2) var(--space-4) 0', background: 'rgba(255,255,255,.14)', color: '#fff' }}>
          <span style={{ flex: 1 }}>{t('movedTo')}: {moved}</span>
          <button style={{ color: '#fff' }} onClick={() => setMoved(null)} aria-label={t('hide')}><Icon name="close" size={16} /></button>
        </div>
      )}

      {shareError && (
        <div className="banner" style={{ margin: 'var(--space-2) var(--space-4) 0', background: 'rgba(180,82,42,.25)' }}>
          {shareError}
        </div>
      )}

      <div className="viewer-bottom">
        <button className="viewer-action" disabled={shareBusy} onClick={share}>
          <Icon name="share" size={20} />
          {shareBusy ? tr('sending') : tr('send')}
        </button>
        <button className="viewer-action" onClick={() => setMoving(true)}>
          <Icon name="chevron" size={20} />
          {t('move')}
        </button>
        <button className="viewer-action" onClick={() => setEditing(true)}>
          <Icon name="edit" size={20} />
          {tr('edit')}
        </button>
        <button className="viewer-action" style={{ color: '#E08B72' }} onClick={() => setEditing('remove')}>
          <Icon name="trash" size={20} />
          {tr('delete')}
        </button>
      </div>

      {editing && (
        <DocSheet
          db={db}
          doc={doc}
          startWithConfirm={editing === 'remove'}
          onUpdate={(docId, data) => {
            actions.updateDocument(docId, data);
            setIndex((i) => Math.min(i, Math.max(data.pages.length - 1, 0)));
          }}
          onRemove={() => { actions.removeDocument(doc.id); navigate(-1); }}
          onAddType={(label) => {
            const next = actions.addCustomType(label);
            return next.customTypes[next.customTypes.length - 1].id;
          }}
          onClose={() => setEditing(false)}
        />
      )}

      {moving && <MoveSheet db={db} doc={doc} onMove={move} onClose={() => setMoving(false)} />}

      {chooser && <OpenWithSheet apps={chooser.apps} onPick={pickApp} onClose={() => setChooser(null)} />}

      {choosingShare && (
        <Sheet title={t('shareWhat')} onClose={() => setChoosingShare(false)}>
          <button className="source-item" onClick={() => doShare([page])}>
            <span className="source-icon"><DocIcon name="file" /></span>
            <span>
              <span className="source-label" style={{ display: 'block' }}>{t('sharePage')}</span>
              <span className="source-hint">{index + 1} / {total}</span>
            </span>
          </button>
          {total > 1 && (
            <button className="source-item" onClick={() => doShare(doc.pages)}>
              <span className="source-icon"><DocIcon name="share" /></span>
              <span>
                <span className="source-label" style={{ display: 'block' }}>{t('shareAll')}</span>
                <span className="source-hint">{t('pagesCount').replace('{n}', total)}</span>
              </span>
            </button>
          )}
          {fieldsText && (
            <button className="source-item" onClick={shareAsText}>
              <span className="source-icon"><DocIcon name="share" /></span>
              <span>
                <span className="source-label" style={{ display: 'block' }}>{t('shareText')}</span>
              </span>
            </button>
          )}
          {images.length > 0 && (
            <button className="source-item" onClick={sharePdf}>
              <span className="source-icon"><DocIcon name="file" /></span>
              <span>
                <span className="source-label" style={{ display: 'block' }}>{t('sharePdf')}</span>
                <span className="source-hint">{t('sharePdfHint').replace('{n}', images.length)}</span>
              </span>
            </button>
          )}
        </Sheet>
      )}
    </div>
  );
}

function NavArrow({ side, disabled, onClick }) {
  if (disabled) return null;
  return (
    <button
      onClick={onClick}
      aria-label={side === 'left' ? tr('prevPage') : tr('nextPage')}
      style={{
        position: 'absolute', top: '50%', [side]: 8, transform: 'translateY(-50%)',
        width: 40, height: 40, borderRadius: '50%', background: 'rgba(0,0,0,.45)',
        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <Icon name={side === 'left' ? 'back' : 'chevron'} size={20} />
    </button>
  );
}
