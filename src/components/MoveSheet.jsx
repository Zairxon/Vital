import DocIcon from './DocIcon.jsx';
import Sheet from './Sheet.jsx';
import Icon from './Icon.jsx';
import { allTypes, foldersOf, folderPath } from '../lib/model.js';
import { useI18n } from '../lib/i18n.jsx';

/** Перенос документа к другому человеку или в другой раздел (тип). */
export default function MoveSheet({ db, doc, onMove, onClose }) {
  const { t } = useI18n();
  const people = [...db.people].sort((a, b) => a.order - b.order).filter((p) => p.id !== doc.personId);
  const folders = foldersOf(db, doc.personId).filter((f) => f.type === doc.type && f.id !== doc.folderId);
  const person = db.people.find((p) => p.id === doc.personId);
  const types = allTypes(db).filter((x) => doc.onMain || x.id !== doc.type);

  return (
    <Sheet title={t('moveTitle')} onClose={onClose}>
      <div className="type-picker-list">
        {!doc.onMain && (
          <button className="type-picker-row" onClick={() => onMove({ onMain: true, folderId: null }, person?.name)}>
            <span className="type-picker-icon"><Icon name="up" size={18} /></span>
            <span className="type-picker-label">{t('moveToMain')} «{person?.name}»</span>
          </button>
        )}
        {(doc.folderId || folders.length > 0) && <div className="group-title">{t('moveToFolder')}</div>}
        {doc.folderId && (
          <button className="type-picker-row" onClick={() => onMove({ folderId: null, onMain: false }, t('sectionRoot'))}>
            <span className="type-picker-icon"><Icon name="back" size={18} /></span>
            <span className="type-picker-label">{t('sectionRoot')}</span>
          </button>
        )}
        {folders.map((f) => {
          const label = folderPath(db, f.id).map((x) => x.name).join(' › ');
          return (
            <button key={f.id} className="type-picker-row" onClick={() => onMove({ folderId: f.id, onMain: false }, label)}>
              <span className="type-picker-icon"><DocIcon name="other" size={34} /></span>
              <span className="type-picker-label">{label}</span>
            </button>
          );
        })}
        {people.length > 0 && <div className="group-title">{t('moveToPerson')}</div>}
        {people.map((p) => (
          <button key={p.id} className="type-picker-row" onClick={() => onMove({ personId: p.id, onMain: false }, p.name)}>
            <span className="type-picker-icon"><Icon name="chevron" size={16} /></span>
            <span className="type-picker-label">{p.name}</span>
          </button>
        ))}
        <div className="group-title">{t('moveToSection')}</div>
        {types.map((x) => (
          <button key={x.id} className="type-picker-row" onClick={() => onMove({ type: x.id, folderId: null, onMain: false }, x.label)}>
            <span className="type-picker-icon"><DocIcon name={x.id} size={34} /></span>
            <span className="type-picker-label">{x.label}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}
