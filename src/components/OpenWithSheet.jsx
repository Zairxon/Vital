import { useState } from 'react';
import Sheet from './Sheet.jsx';
import Toggle from './Toggle.jsx';
import { useI18n } from '../lib/i18n.jsx';

/** Выбор приложения для файла — в стиле Vital вместо системного окна. */
export default function OpenWithSheet({ apps, onPick, onClose }) {
  const { t } = useI18n();
  const [remember, setRemember] = useState(true);

  return (
    <Sheet title={t('openWithTitle')} onClose={onClose}>
      <div className="type-picker-list">
        {apps.map((app) => (
          <button key={app.id} className="type-picker-row" onClick={() => onPick(app.id, remember)}>
            <img src={app.icon} alt="" width="32" height="32" />
            <span className="type-picker-label">{app.label}</span>
          </button>
        ))}
      </div>
      <div className="settings-row">
        <span className="settings-row-label">{t('rememberChoice')}</span>
        <Toggle checked={remember} onChange={setRemember} />
      </div>
    </Sheet>
  );
}
