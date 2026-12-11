import { useRef, useState } from 'react';
import { useDb } from '../state/DbContext.jsx';
import { takePhoto, pickFromGallery, pickFiles } from '../lib/pick.js';
import AddSheet from './AddSheet.jsx';
import DocSheet from './DocSheet.jsx';
import Sheet from './Sheet.jsx';
import { useI18n } from '../lib/i18n.jsx';

/**
 * Весь путь добавления документа: откуда взять → окно документа.
 * Если задана папка, документ создаётся в ней (и в её разделе).
 */
export default function NewDocument({ personId, type = null, folderId = null, onClose }) {
  const { db, actions } = useDb();
  const { t } = useI18n();
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState(null);
  const [started, setStarted] = useState(false); // источник выбран, AddSheet не нужен
  const startedRef = useRef(false);

  async function pick(source) {
    startedRef.current = true;
    setStarted(true);
    try {
      const picked = source === 'camera' ? await takePhoto()
        : source === 'file' ? await pickFiles()
          : await pickFromGallery();
      if (picked.length) setDraft(picked);
      else onClose();
    } catch (e) {
      const permission = String(e?.message || '').toLowerCase().includes('permission');
      setError(
        permission
          ? 'Нет доступа к камере, галерее или файлам. Разрешите доступ в настройках телефона.'
          : source === 'file'
            ? 'Не удалось прочитать файл. Попробуйте выбрать другой.'
            : 'Не удалось получить фото. Попробуйте ещё раз.'
      );
    }
  }

  if (error) {
    return (
      <Sheet title={t('error')} onClose={onClose}>
        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)', lineHeight: 1.6 }}>{error}</p>
        <div className="sheet-actions">
          <button className="btn btn-primary" onClick={onClose}>OK</button>
        </div>
      </Sheet>
    );
  }

  if (draft) {
    return (
      <DocSheet
        db={db}
        picked={draft}
        defaultType={type}
        onCreate={(data) => actions.addDocument({
          personId,
          ...data,
          // Сменили раздел в окне документа — он уходит из этой папки.
          folderId: folderId && data.type === type ? folderId : null,
        })}
        onAddType={(label) => {
          const next = actions.addCustomType(label);
          return next.customTypes[next.customTypes.length - 1].id;
        }}
        onClose={onClose}
      />
    );
  }

  if (started) return null;
  // AddSheet закрывается и при выборе источника, и при отмене: отличаем их после тика.
  return <AddSheet onPick={pick} onClose={() => setTimeout(() => { if (!startedRef.current) onClose(); }, 0)} />;
}
