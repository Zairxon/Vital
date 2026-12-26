import Sheet from './Sheet.jsx';
import Icon from './Icon.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { isNative } from '../lib/platform.js';

/** Откуда взять страницы документа. */
export default function AddSheet({ onPick, onClose, allowFiles = true }) {
  const { t } = useI18n();
  const items = [
    ...(isNative() ? [{ id: 'scan', icon: 'file', label: t('srcScan'), hint: t('srcScanHint') }] : []),
    { id: 'camera', icon: 'camera', label: t('srcCamera'), hint: t('srcCameraHint') },
    { id: 'gallery', icon: 'image', label: t('srcGallery'), hint: t('srcGalleryHint') },
    { id: 'file', icon: 'file', label: t('srcFile'), hint: t('srcFileHint'), disabled: !allowFiles },
    { id: 'card', emoji: '💳', label: t('type_card'), hint: t('noFileHint') },
    { id: 'company', emoji: '🏢', label: t('type_company'), hint: t('noFileHint') },
  ];

  return (
    <Sheet title={t('addDocTitle')} onClose={onClose}>
      {items.map((item) => (
        <button
          key={item.id}
          className="source-item"
          disabled={item.disabled}
          onClick={() => { onClose(); onPick(item.id); }}
        >
          <span className="source-icon">{item.emoji || <Icon name={item.icon} size={22} />}</span>
          <span>
            <span className="source-label" style={{ display: 'block' }}>{item.label}</span>
            <span className="source-hint">{item.hint}</span>
          </span>
        </button>
      ))}
    </Sheet>
  );
}
