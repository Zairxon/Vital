import { useRef, useState } from 'react';
import { useDb } from '../state/DbContext.jsx';
import { takePhoto, pickFromGallery, pickFiles, scanPages } from '../lib/pick.js';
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

  const [manual, setManual] = useState(false);

  async function pick(source) {
    startedRef.current = true;
    setStarted(true);
    if (source === 'manual') { // только данные, без файла
      setManual(true);
      setDraft([]);
      return;
    }
    try {
      const picked = source === 'scan' ? await scanPages()
        : source === 'camera' ? await takePhoto()
        : source === 'file' ? await pickFiles()
          : await pickFromGallery();
      if (picked.length) setDraft(picked);
      else onClose();
    } catch (e) {
      const message = String(e?.message || '').toLowerCase();
      setError(t(
        message.includes('scanner-installing') ? 'scanInstalling'
          : message.includes('permission') ? 'noAccess'
            : source === 'file' ? 'fileReadFail'
              : source === 'scan' ? 'scanFail' : 'photoFail'
      ));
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
        // Раздел не задан — сначала выбрать тип из списка.
        startPickingType={manual && !type}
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
