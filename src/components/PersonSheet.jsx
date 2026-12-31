import { done } from '../lib/fx.js';
import { tr } from '../lib/strings.js';
import { useEffect, useRef, useState } from 'react';
import Sheet, { Confirm } from './Sheet.jsx';
import { useI18n } from '../lib/i18n.jsx';
import Icon from './Icon.jsx';
import Thumb from './Thumb.jsx';
import AvatarCropper from './AvatarCropper.jsx';
import { saveBlob, deleteBlob } from '../lib/files.js';
import { pickFromGallery, takePhoto } from '../lib/pick.js';

/**
 * Добавление и редактирование человека вместе с его мини-фото.
 * Фото пишется на диск только при сохранении — если карточку закрыли,
 * на диске не остаётся лишних файлов.
 */
export default function PersonSheet({ person, docCount = 0, onSave, onRemove, onClose }) {
  const { t } = useI18n();
  const [name, setName] = useState(person?.name || '');
  const [relation, setRelation] = useState(person?.relation || '');
  const [avatarFileId, setAvatarFileId] = useState(person?.avatarFileId || null);
  const [draft, setDraft] = useState(null); // { blob, previewUrl } — новое фото (уже кадрированное)
  const [cropping, setCropping] = useState(null); // сырой Blob, ждёт позиционирования
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const draftRef = useRef(null);
  draftRef.current = draft;
  useEffect(() => () => {
    if (draftRef.current?.previewUrl) URL.revokeObjectURL(draftRef.current.previewUrl);
  }, []);

  const canSave = name.trim().length > 0;

  async function pickAvatar(source) {
    setError(null);
    try {
      const picked = source === 'camera' ? await takePhoto() : await pickFromGallery();
      const first = picked[0];
      if (!first) return;
      setCropping(first.blob);
    } catch (e) {
      setError(
        String(e?.message || '').toLowerCase().includes('permission')
          ? tr('photoNoAccess')
          : tr('photoFail')
      );
    }
  }

  function dropAvatar() {
    if (draft?.previewUrl) URL.revokeObjectURL(draft.previewUrl);
    setDraft(null);
    setAvatarFileId(null);
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      let nextAvatar = avatarFileId;

      // Кроппер уже отдаёт готовый квадрат 480×480 с нужным кадрированием —
      // здесь просто записываем его на диск.
      if (draft) {
        nextAvatar = await saveBlob(draft.blob, 'jpg');
      }

      onSave({ name: name.trim(), relation: relation.trim(), avatarFileId: nextAvatar });
      done(tr('savedDone'));

      // Старое фото убираем только после того, как новое записано и сохранено.
      const old = person?.avatarFileId;
      if (old && old !== nextAvatar) await deleteBlob(old);

      onClose();
    } catch {
      setError(tr('photoSaveFail'));
      setBusy(false);
    }
  }

  if (cropping) {
    return (
      <AvatarCropper
        blob={cropping}
        onCancel={() => setCropping(null)}
        onConfirm={(croppedBlob) => {
          if (draft?.previewUrl) URL.revokeObjectURL(draft.previewUrl);
          setDraft({ blob: croppedBlob, previewUrl: URL.createObjectURL(croppedBlob) });
          setCropping(null);
        }}
      />
    );
  }

  if (confirming) {
    return (
      <Confirm
        title={t('deletePersonTitle')}
        text={t('deletePersonText').replace('{name}', person.name).replace('{n}', docCount)}
        onConfirm={onRemove}
        onClose={onClose}
      />
    );
  }

  const hasPhoto = Boolean(draft || avatarFileId);

  return (
    <Sheet title={person ? tr('edit') : tr('newPerson')} onClose={busy ? () => {} : onClose}>
      <div className="avatar-edit">
        <div className="avatar-big">
          {draft
            ? <img src={draft.previewUrl} alt="" />
            : avatarFileId
              ? <Thumb fileId={avatarFileId} alt="" style={{ width: '100%', height: '100%' }} fallbackIcon="image" />
              : <span>{(name.trim()[0] || '?').toUpperCase()}</span>}
        </div>

        <div className="avatar-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => pickAvatar('gallery')} disabled={busy}>
            <Icon name="image" size={16} />
            {hasPhoto ? tr('changePhoto') : tr('addPhoto')}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => pickAvatar('camera')} disabled={busy}>
            <Icon name="camera" size={16} />
            {tr('takeShot')}
          </button>
          {hasPhoto && (
            <button className="btn btn-danger btn-sm" onClick={dropAvatar} disabled={busy}>
              {tr('removePhoto')}
            </button>
          )}
        </div>
      </div>

      <div className="field">
        <label className="sr-only" htmlFor="person-name">{tr('personName')}</label>
        <input
          id="person-name"
          value={name}
          autoFocus
          placeholder={tr('personName')}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="field">
        <label className="sr-only" htmlFor="person-relation">{tr('relation')}</label>
        <input
          id="person-relation"
          value={relation}
          placeholder={tr('relation')}
          onChange={(e) => setRelation(e.target.value)}
        />
      </div>

      {error && <div className="banner" style={{ margin: '0 0 var(--space-3)' }}>{error}</div>}

      <div className="sheet-actions">
        <button className="btn btn-ghost" onClick={onClose} disabled={busy}>{tr('cancel')}</button>
        <button className="btn btn-primary" disabled={!canSave || busy} onClick={save}>
          {busy ? tr('saving') : tr('save')}
        </button>
      </div>

      {person && (
        <button
          className="btn btn-danger btn-block"
          style={{ marginTop: 'var(--space-2)' }}
          onClick={() => setConfirming(true)}
          disabled={busy}
        >
          {tr('deletePerson')}
        </button>
      )}
    </Sheet>
  );
}
