import DocIcon from '../components/DocIcon.jsx';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useDb } from '../state/DbContext.jsx';
import { childFolders, countInFolder, folderPath, typeLabel } from '../lib/model.js';
import { useI18n } from '../lib/i18n.jsx';
import { sectionColor } from '../lib/sectionColor.js';
import Icon from '../components/Icon.jsx';
import Sheet from '../components/Sheet.jsx';
import SortableList from '../components/SortableList.jsx';
import DocCard from '../components/DocCard.jsx';
import FolderCard from '../components/FolderCard.jsx';
import FolderSheet from '../components/FolderSheet.jsx';
import NewDocument from '../components/NewDocument.jsx';

/** Содержимое папки: вложенные папки и документы. */
export default function Folder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { db, actions } = useDb();
  const { t } = useI18n();
  const [menu, setMenu] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newFolder, setNewFolder] = useState(false);
  const [editing, setEditing] = useState(false);

  const folder = (db.folders || []).find((f) => f.id === id);
  const person = folder && db.people.find((p) => p.id === folder.personId);
  if (!folder || !person) return <Navigate to="/" replace />;

  const path = folderPath(db, folder.id);
  const subfolders = childFolders(db, folder.personId, folder.type, folder.id);
  const docs = db.documents
    .filter((d) => d.folderId === folder.id)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const crumbs = [person.name, typeLabel(db, folder.type), ...path.slice(0, -1).map((f) => f.name)].join(' › ');
  const empty = subfolders.length === 0 && docs.length === 0;

  return (
    <div className="screen" style={sectionColor(folder.type)}>
      <div className="folder-top">
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label={t('back')}>
          <Icon name="back" size={20} />
        </button>
        <div className="folder-heading">
          <div className="folder-crumbs">{crumbs}</div>
          <div className="folder-title"><DocIcon name="other" size={28} /> {folder.name}</div>
        </div>
        <button className="icon-btn" onClick={() => setEditing(true)} aria-label={t('editFolder')}>
          <Icon name="edit" size={20} />
        </button>
      </div>

      <div className="screen-body">
        {empty ? (
          <div className="empty">
            <div className="empty-icon"><DocIcon name="other" size={72} /></div>
            <div className="empty-title">{t('folderEmpty')}</div>
            <div className="empty-text">{t('folderEmptyText')}</div>
          </div>
        ) : (
          <>
            {docs.length > 1 && <div className="sort-hint">{t('sortHint')}</div>}
            {subfolders.map((f) => <FolderCard key={f.id} folder={f} />)}
            <SortableList items={docs} onReorder={actions.reorderDocuments}>
              {(doc) => <DocCard doc={doc} onOpen={(d) => navigate(`/doc/${d.id}`, { state: { autoOpen: true } })} />}
            </SortableList>
          </>
        )}
      </div>

      <button className="fab" onClick={() => setMenu(true)}>
        <Icon name="plus" size={20} />
        {t('add')}
      </button>

      {menu && (
        <Sheet title={t('add')} onClose={() => setMenu(false)}>
          <button className="source-item" onClick={() => { setMenu(false); setAdding(true); }}>
            <span className="source-icon"><DocIcon name="file" /></span>
            <span className="source-label">{t('addDocument')}</span>
          </button>
          <button className="source-item" onClick={() => { setMenu(false); setNewFolder(true); }}>
            <span className="source-icon"><DocIcon name="other" /></span>
            <span className="source-label">{t('addFolder')}</span>
          </button>
        </Sheet>
      )}

      {adding && <NewDocument personId={folder.personId} type={folder.type} folderId={folder.id} onClose={() => setAdding(false)} />}

      {newFolder && (
        <FolderSheet
          db={db}
          defaultType={folder.type}
          onSave={({ name }) => actions.addFolder({ personId: folder.personId, type: folder.type, parentId: folder.id, name })}
          onClose={() => setNewFolder(false)}
        />
      )}

      {editing && (
        <FolderSheet
          db={db}
          folder={folder}
          countInside={countInFolder(db, folder.id).docs + subfolders.length}
          onSave={({ name }) => actions.renameFolder(folder.id, name)}
          onRemove={() => { actions.removeFolder(folder.id); navigate(-1); }}
          onClose={() => setEditing(false)}
        />
      )}
    </div>
  );
}
