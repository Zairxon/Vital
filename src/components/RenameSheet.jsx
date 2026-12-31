import { useState } from 'react';
import Sheet from './Sheet.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { DOC_TYPES } from '../lib/constants.js';

/** Новое название раздела. У встроенного раздела пустое поле возвращает прежнее имя. */
export default function RenameSheet({ typeId, label, onSave, onClose }) {
  const { t } = useI18n();
  const [name, setName] = useState(label);
  const builtIn = DOC_TYPES.some((x) => x.id === typeId);
  const canSave = builtIn || name.trim().length > 0;

  function save() {
    if (!canSave) return;
    onSave(name);
    onClose();
  }

  return (
    <Sheet title={t('renameSection')} onClose={onClose}>
      <div className="field">
        <label className="sr-only" htmlFor="section-name">{t('sectionName')}</label>
        <input id="section-name" value={name} maxLength={60} placeholder={t('sectionName')}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()} />
        {builtIn && <div className="field-hint">{t('sectionNameHint')}</div>}
      </div>
      <div className="sheet-actions">
        <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
        <button className="btn btn-primary" disabled={!canSave} onClick={save}>{t('save')}</button>
      </div>
    </Sheet>
  );
}
