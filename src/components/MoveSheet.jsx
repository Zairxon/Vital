import Sheet from './Sheet.jsx';
import Icon from './Icon.jsx';
import { allTypes } from '../lib/model.js';
import { useI18n } from '../lib/i18n.jsx';

/** Перенос документа к другому человеку или в другой раздел (тип). */
export default function MoveSheet({ db, doc, onMove, onClose }) {
  const { t } = useI18n();
  const people = [...db.people].sort((a, b) => a.order - b.order).filter((p) => p.id !== doc.personId);
  const types = allTypes(db).filter((x) => x.id !== doc.type);

  return (
    <Sheet title={t('moveTitle')} onClose={onClose}>
      <div className="type-picker-list">
        {people.length > 0 && <div className="group-title">{t('moveToPerson')}</div>}
        {people.map((p) => (
          <button key={p.id} className="type-picker-row" onClick={() => onMove({ personId: p.id }, p.name)}>
            <span className="type-picker-icon"><Icon name="chevron" size={16} /></span>
            <span className="type-picker-label">{p.name}</span>
          </button>
        ))}
        <div className="group-title">{t('moveToSection')}</div>
        {types.map((x) => (
          <button key={x.id} className="type-picker-row" onClick={() => onMove({ type: x.id }, x.label)}>
            <span className="type-picker-icon">{x.icon || '📁'}</span>
            <span className="type-picker-label">{x.label}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
