import DocIcon from './DocIcon.jsx';
import { useNavigate } from 'react-router-dom';
import { useDb } from '../state/DbContext.jsx';
import { countInFolder } from '../lib/model.js';
import { useI18n } from '../lib/i18n.jsx';
import Icon from './Icon.jsx';

/** Папка в списке: название и сколько внутри. */
export default function FolderCard({ folder }) {
  const navigate = useNavigate();
  const { db } = useDb();
  const { t } = useI18n();
  const { folders, docs } = countInFolder(db, folder.id);
  const meta = folders + docs === 0
    ? t('folderEmpty')
    : [folders ? `${t('foldersLabel')}: ${folders}` : '', docs ? `${t('docsLabel')}: ${docs}` : ''].filter(Boolean).join(' · ');

  return (
    <button className="doc-card" onClick={() => navigate(`/folder/${folder.id}`)}>
      <div className="doc-thumb folder-thumb"><DocIcon name="other" /></div>
      <div className="doc-info">
        <div className="doc-title">{folder.name}</div>
        <div className="doc-meta">{meta}</div>
      </div>
      <Icon name="chevron" size={16} style={{ color: 'var(--text-hint)' }} />
    </button>
  );
}
