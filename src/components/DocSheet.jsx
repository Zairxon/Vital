import DocIcon from './DocIcon.jsx';
import { tr } from '../lib/strings.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import Sheet, { Confirm } from './Sheet.jsx';
import { useI18n } from '../lib/i18n.jsx';
import Icon from './Icon.jsx';
import Thumb from './Thumb.jsx';
import DatePicker, { formatIsoDate } from './DatePicker.jsx';
import { saveBlob, deleteBlobs, extFor, formatBytes } from '../lib/files.js';
import { makeThumbnail } from '../lib/image.js';
import { allTypes } from '../lib/model.js';
import SortableList from './SortableList.jsx';
import { isKeyFile } from '../lib/openers.js';
import { takePhoto, pickFromGallery } from '../lib/pick.js';
import { PAGE_KINDS } from '../lib/constants.js';
import {
  FORMS, formOf, labelKey, formatCardNumber, formatCardExpiry, cardExpiryDate,
  formatPhone, isPhoneValid, fieldsFromNotes,
} from '../lib/fields.js';

const NEW_TYPE = '__new';
const NUMERIC = ['pinfl', 'cardNumber', 'cardExpiry', 'cardAccount', 'mfo', 'ifut', 'stir', 'accountSum', 'accountUsd'];
const FORMAT = { cardNumber: formatCardNumber, cardExpiry: formatCardExpiry, phone: formatPhone };
const formByType = (type) => (type === 'card' || type === 'company' ? type : 'doc');

export function kindOf(mime) {
  if (mime?.startsWith('image/')) return PAGE_KINDS.IMAGE;
  if (mime === 'application/pdf') return PAGE_KINDS.PDF;
  return PAGE_KINDS.DOC;
}

/**
 * Создание и редактирование документа. Байты пишутся на диск только при
 * сохранении — если модалку закрыли, на диске не остаётся мусора.
 */
export default function DocSheet({ db, doc, picked = [], startWithConfirm = false, defaultType = null, defaultForm = null, onCreate, onUpdate, onRemove, onAddType, onClose }) {
  const { t } = useI18n();
  const keyName = picked.find((p) => isKeyFile(p.name))?.name || '';
  const [title, setTitle] = useState(doc?.title || keyName);
  const [type, setType] = useState(doc?.type || defaultType || (keyName ? 'ecp' : 'passport'));
  const [newType, setNewType] = useState('');
  const [notes, setNotes] = useState(() => {
    const lines = (doc?.note || '').split('\n').filter((l) => l.trim());
    return lines.length ? lines : [''];
  });
  const [expiryDate, setExpiryDate] = useState(doc?.expiryDate || '');
  const [fields, setFields] = useState(() => (doc
    ? { ...(doc.fields || {}) }
    : { form: defaultForm || formByType(defaultType) }));
  const form = formOf(fields);
  const [pickingIssued, setPickingIssued] = useState(false);
  const setField = (key, value) => setFields((prev) => ({ ...prev, [key]: value }));
  const [pages, setPages] = useState(() => [
    ...(doc?.pages || []).map((p) => ({ kind: 'saved', page: p })),
    ...picked.map((p) => ({ kind: 'fresh', ...p, previewUrl: URL.createObjectURL(p.blob) })),
  ]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [confirming, setConfirming] = useState(startWithConfirm);
  const [pickingType, setPickingType] = useState(false);
  const [pickingDate, setPickingDate] = useState(false);

  // Ссылки на превью освобождаются один раз при закрытии модалки: если
  // чистить их на каждое изменение pages, удаление одной страницы погасит
  // превью всех остальных.
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  useEffect(() => () => {
    pagesRef.current.forEach((p) => p.previewUrl && URL.revokeObjectURL(p.previewUrl));
  }, []);

  const types = useMemo(() => allTypes(db), [db]);
  const phoneBad = form !== 'doc' && !isPhoneValid(fields.phone);
  const cardDateBad = form === 'card' && Boolean(fields.cardExpiry) && !cardExpiryDate(fields.cardExpiry);
  const canSave = title.trim().length > 0 && (type !== NEW_TYPE || newType.trim().length > 0)
    && !phoneBad && !cardDateBad;
  const typeLabel = type === NEW_TYPE
    ? tr('ownTypeDots')
    : (types.find((t) => t.id === type)?.label || tr('chooseType'));

  function removePage(index) {
    setPages((prev) => prev.filter((_, i) => i !== index));
  }

  async function addPhoto(source) {
    setError(null);
    try {
      const added = await (source === 'camera' ? takePhoto() : pickFromGallery());
      setPages((prev) => [...prev, ...added.map((p) => ({ kind: 'fresh', ...p, previewUrl: URL.createObjectURL(p.blob) }))]);
    } catch (e) {
      // Отмену пользователь видит сам — это не ошибка.
      if (!/cancel/i.test(String(e?.message))) setError(tr('photoFail'));
    }
  }

  async function save() {
    setBusy(true);
    setError(null);
    const written = [];
    try {
      let typeId = type;
      if (type === NEW_TYPE) typeId = onAddType(newType.trim());

      const finalPages = [];
      for (const item of pages) {
        if (item.kind === 'saved') { finalPages.push(item.page); continue; }

        const ext = extFor(item.mime, item.name);
        const fileId = await saveBlob(item.blob, ext);
        written.push(fileId);

        let thumbId = null;
        if (kindOf(item.mime) === PAGE_KINDS.IMAGE) {
          try {
            thumbId = await saveBlob(await makeThumbnail(item.blob), 'jpg');
            written.push(thumbId);
          } catch {
            thumbId = null; // без миниатюры список просто покажет полное фото
          }
        }

        finalPages.push({
          fileId, thumbId, kind: kindOf(item.mime), mime: item.mime,
          size: item.blob.size, name: item.name,
        });
      }

      // Страницы, которые убрали при редактировании, стираем с диска.
      const keptIds = new Set(finalPages.flatMap((p) => [p.fileId, p.thumbId]).filter(Boolean));
      const dropped = (doc?.pages || [])
        .flatMap((p) => [p.fileId, p.thumbId])
        .filter((id) => id && !keptIds.has(id));

      const data = {
        type: typeId, title: title.trim(), note: notes.map((n) => n.trim()).filter(Boolean).join('\n'),
        // У карты срок берётся из «ММ/ГГ» — тогда придёт напоминание о замене.
        expiryDate: (form === 'card' ? cardExpiryDate(fields.cardExpiry) : expiryDate) || null,
        fields, pages: finalPages,
      };
      if (doc) onUpdate(doc.id, data);
      else onCreate(data);

      if (dropped.length) await deleteBlobs(dropped);
      onClose();
    } catch (e) {
      // Записанное до ошибки убираем — в базе этих страниц всё равно нет.
      await deleteBlobs(written);
      setError(e?.message?.includes('space') || e?.name === 'QuotaExceededError'
        ? tr('noSpace')
        : tr('docSaveFail'));
      setBusy(false);
    }
  }

  if (confirming) {
    return (
      <Confirm
        title={t('deleteDocTitle')}
        text={t('deleteDocText')}
        onConfirm={onRemove}
        onClose={onClose}
      />
    );
  }

  if (pickingIssued) {
    return (
      <DatePicker
        title={t('fIssuedDate')}
        value={fields.issuedDate}
        onPick={(iso) => { setField('issuedDate', iso); setPickingIssued(false); }}
        onClose={() => setPickingIssued(false)}
      />
    );
  }

  if (pickingDate) {
    return (
      <DatePicker
        value={expiryDate}
        onPick={(iso) => { setExpiryDate(iso); setPickingDate(false); }}
        onClose={() => setPickingDate(false)}
      />
    );
  }

  if (pickingType) {
    return (
      <Sheet title={tr('docType')} onClose={() => setPickingType(false)}>
        <div className="type-picker-list">
          {types.map((t) => (
            <button
              key={t.id}
              className={`type-picker-row ${type === t.id ? 'is-selected' : ''}`}
              onClick={() => {
                setType(t.id);
                if (formByType(t.id) !== 'doc') setField('form', t.id);
                setPickingType(false);
              }}
            >
              <span className="type-picker-icon"><DocIcon name={t.id} size={34} /></span>
              <span className="type-picker-label">{t.label}</span>
              {type === t.id && <Icon name="chevron" size={16} style={{ color: 'var(--accent)', transform: 'rotate(90deg)' }} />}
            </button>
          ))}
          <button
            className={`type-picker-row ${type === NEW_TYPE ? 'is-selected' : ''}`}
            onClick={() => { setType(NEW_TYPE); setPickingType(false); }}
          >
            <span className="type-picker-icon"><Icon name="plus" size={16} /></span>
            <span className="type-picker-label">{tr('ownTypeDots')}</span>
          </button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title={doc ? tr('editDocument') : tr('newDocument')} onClose={busy ? () => {} : onClose}>
      {pages.length > 0 && (
        <div className="page-grid">
          {pages.map((item, i) => (
            <div className="page-tile" key={i}>
              {item.kind === 'fresh'
                ? (kindOf(item.mime) === PAGE_KINDS.IMAGE
                  ? <img src={item.previewUrl} alt="" />
                  : <FileTile name={item.name} size={item.blob.size} />)
                : (item.page.kind === PAGE_KINDS.IMAGE
                  ? <Thumb fileId={item.page.thumbId || item.page.fileId} style={{ width: '100%', height: '100%' }} />
                  : <FileTile name={item.page.name} size={item.page.size} />)}
              <button className="page-tile-remove" onClick={() => removePage(i)} aria-label={tr('removePage')}>
                <Icon name="close" size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      {form === 'card' && (
        <div className="field">
          <label>{tr('cardPhoto')}</label>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            {['camera', 'gallery'].map((id) => (
              <button key={id} type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => addPhoto(id)}>
                <Icon name={id === 'camera' ? 'camera' : 'image'} size={16} />
                {tr(id === 'camera' ? 'cardShoot' : 'cardFromGallery')}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="field">
        <label className="sr-only" htmlFor="doc-type-btn">{tr('docType')}</label>
        <button
          id="doc-type-btn"
          type="button"
          className="type-picker-trigger"
          onClick={() => setPickingType(true)}
        >
          <span>{typeLabel}</span>
          <Icon name="chevron" size={16} style={{ color: 'var(--text-hint)', transform: 'rotate(90deg)' }} />
        </button>
      </div>

      {type === NEW_TYPE && (
        <div className="field">
          <label className="sr-only" htmlFor="doc-newtype">{tr('typeName')}</label>
          <input id="doc-newtype" value={newType} placeholder={tr('typeName')}
            onChange={(e) => setNewType(e.target.value)} />
        </div>
      )}

      <div className="field">
        <label className="sr-only" htmlFor="doc-title">{tr(form === 'card' ? 'cardTitle' : 'docName')}</label>
        <input id="doc-title" value={title} placeholder={tr(form === 'card' ? 'cardTitle' : 'docName')}
          onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div className="field">
        <label>{tr('formTitle')}</label>
        <div className="form-chips">
          {['doc', 'card', 'company'].map((id) => (
            <button key={id} type="button" className={`form-chip ${form === id ? 'is-on' : ''}`}
              onClick={() => setField('form', id)}>
              {tr(`form_${id}`)}
            </button>
          ))}
        </div>
        {form !== 'doc' && fieldsFromNotes(fields, notes).notes.length < notes.length && (
          <button type="button" className="btn btn-ghost btn-block" style={{ marginTop: 'var(--space-2)' }}
            onClick={() => {
              const moved = fieldsFromNotes(fields, notes);
              setFields(moved.fields);
              setNotes(moved.notes.length ? moved.notes : ['']);
            }}>
            {tr('fromNotes')}
          </button>
        )}
      </div>

      {FORMS[form].filter((key) => key !== 'issuedDate').map((key) => (
        <div className="field" key={key}>
          <label className="sr-only" htmlFor={`doc-${key}`}>{tr(labelKey(key))}</label>
          <input id={`doc-${key}`} value={fields[key] || ''}
            inputMode={key === 'phone' ? 'tel' : NUMERIC.includes(key) ? 'numeric' : undefined}
            placeholder={key === 'phone' ? `${tr(labelKey(key))}: +998 __ ___ __ __`
              : key === 'cardExpiry' ? `${tr(labelKey(key))} (${tr('cardExpiryHint')})` : tr(labelKey(key))}
            onChange={(e) => setField(key, FORMAT[key] ? FORMAT[key](e.target.value) : e.target.value)} />
          {key === 'phone' && phoneBad && <div className="field-error">{tr('phoneBad')}</div>}
          {key === 'cardExpiry' && cardDateBad && <div className="field-error">{tr('cardExpiryBad')}</div>}
        </div>
      ))}

      {form === 'doc' && (
        <div className="field">
          <label className="sr-only" htmlFor="doc-issued">{t('fIssuedDate')}</label>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button id="doc-issued" type="button" className="date-field" onClick={() => setPickingIssued(true)}>
              {fields.issuedDate ? formatIsoDate(fields.issuedDate) : <span className="date-placeholder">{t('fIssuedDate')}</span>}
            </button>
            {fields.issuedDate && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setField('issuedDate', '')} aria-label={t('delete')}>
                <Icon name="close" size={16} />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="field">
        <label className="sr-only" htmlFor="doc-note-0">{tr('notes')}</label>
        <SortableList
          handle=".note-grip"
          items={notes.map((text, i) => ({ id: String(i), text, i }))}
          onReorder={(ids) => setNotes((prev) => ids.map((id) => prev[Number(id)]))}
        >
          {({ text: n, i }) => (
            <div className="note-row">
              {notes.length > 1 && <span className="note-grip" aria-hidden="true">⠿</span>}
              <input id={`doc-note-${i}`} value={n}
                placeholder={i === 0 ? tr('notes') : tr('noteExample2')}
                onChange={(e) => setNotes((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))} />
              {(notes.length > 1 || n) && (
                <button type="button" className="icon-btn" aria-label={tr('removeNote')}
                  onClick={() => setNotes((prev) => (prev.length > 1 ? prev.filter((_, j) => j !== i) : ['']))}>
                  <Icon name="close" size={18} />
                </button>
              )}
            </div>
          )}
        </SortableList>
        <button type="button" className="btn btn-ghost btn-block"
          onClick={() => setNotes((prev) => [...prev, ''])}>
          <Icon name="plus" size={16} />
          {tr('addNote')}
        </button>
        <div className="field-hint">{tr('noteHint')}</div>
      </div>

      {form !== 'card' && (
        <div className="field">
          <label className="sr-only" htmlFor="doc-expiry">{tr('expiryTitle')}</label>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button
              id="doc-expiry"
              type="button"
              className="date-field"
              onClick={() => setPickingDate(true)}
            >
              {expiryDate ? formatIsoDate(expiryDate) : <span className="date-placeholder">{tr('expiryTitle')}</span>}
            </button>
            {expiryDate && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setExpiryDate('')}
                aria-label={tr('removeExpiry')}
              >
                <Icon name="close" size={16} />
              </button>
            )}
          </div>
          <div className="field-hint">{tr('expiryHint')}</div>
        </div>
      )}

      {error && (
        <div className="banner" style={{ margin: '0 0 var(--space-3)' }}>{error}</div>
      )}

      <div className="sheet-actions">
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>{tr('cancel')}</button>
        <button className="btn btn-primary" disabled={!canSave || busy} onClick={save}>
          {busy ? tr('saving') : tr('save')}
        </button>
      </div>

      {doc && (
        <button className="btn btn-danger btn-block" style={{ marginTop: 'var(--space-2)' }}
          onClick={() => setConfirming(true)}>
          {tr('deleteDocument')}
        </button>
      )}
    </Sheet>
  );
}

function FileTile({ name, size }) {
  return (
    <div style={{
      width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 2,
      color: 'var(--text-muted)', fontSize: 10, padding: 4, textAlign: 'center',
    }}>
      <Icon name="file" size={18} />
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
        {name}
      </span>
      <span>{formatBytes(size)}</span>
    </div>
  );
}
