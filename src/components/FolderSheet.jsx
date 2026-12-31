import DocIcon from './DocIcon.jsx';
import { useState } from 'react';
import Sheet, { Confirm } from './Sheet.jsx';
import Icon from './Icon.jsx';
import { allTypes } from '../lib/model.js';
import { useI18n } from '../lib/i18n.jsx';

/**
 * Создание и изменение папки. Раздел выбирают только при создании папки
 * на экране человека; внутри папки раздел наследуется от неё.
 */
export default function FolderSheet({ db, folder, defaultType = 'other', askType = false, countInside = 0, onSave, onRemove, onClose }) {
  const { t } = useI18n();
  const [name, setName] = useState(folder?.name || '');
  const [type, setType] = useState(folder?.type || defaultType);
  const [pickingType, setPickingType] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const types = allTypes(db);
  const canSave = name.trim().length > 0;

  function save() {
    if (!canSave) return;
    onSave({ name: name.trim(), type });
    onClose();
  }

  if (confirming) {
    return (
      <Confirm
        title={t('deleteFolder')}
        text={`«${folder.name}». ${countInside ? t('deleteFolderMoves') : t('deleteFolderEmpty')}`}
        confirmLabel={t('delete')}
        onConfirm={onRemove}
        onClose={onClose}
      />
    );
  }

  if (pickingType) {
    return (
      <Sheet title={t('sectionLabel')} onClose={() => setPickingType(false)}>
        <div className="type-picker-list">
          {types.map((x) => (
            <button key={x.id} className={`type-picker-row ${type === x.id ? 'is-selected' : ''}`}
              onClick={() => { setType(x.id); setPickingType(false); }}>
              <span className="type-picker-icon"><DocIcon name={x.id} size={34} /></span>
              <span className="type-picker-label">{x.label}</span>
            </button>
          ))}
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title={folder ? t('editFolder') : t('newFolder')} onClose={onClose}>
      <div className="field">
        <label className="sr-only" htmlFor="folder-name">{t('folderName')}</label>
        <input id="folder-name" value={name} maxLength={60} autoFocus placeholder={t('folderName')}
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />
      </div>

      {askType && (
        <div className="field">
          <label className="sr-only" htmlFor="folder-type">{t('sectionLabel')}</label>
          <button id="folder-type" type="button" className="type-picker-trigger" onClick={() => setPickingType(true)}>
            <span>{types.find((x) => x.id === type)?.label}</span>
            <Icon name="chevron" size={16} style={{ color: 'var(--text-hint)', transform: 'rotate(90deg)' }} />
          </button>
        </div>
      )}

      <div className="sheet-actions">
        <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
        <button className="btn btn-primary" disabled={!canSave} onClick={save}>{t('save')}</button>
      </div>

      {folder && (
        <button className="btn btn-danger btn-block" style={{ marginTop: 'var(--space-2)' }} onClick={() => setConfirming(true)}>
          {t('deleteFolder')}
        </button>
      )}
    </Sheet>
  );
}
