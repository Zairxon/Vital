import DocIcon from '../components/DocIcon.jsx';
import { tr } from '../lib/strings.js';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useDb } from '../state/DbContext.jsx';
import { documentsOf, foldersOf } from '../lib/model.js';
import { groupByType, mainLayout } from '../lib/search.js';
import { sectionColor, personColor } from '../lib/sectionColor.js';
import RenameSheet from '../components/RenameSheet.jsx';
import SortableList from '../components/SortableList.jsx';
import { useI18n } from '../lib/i18n.jsx';
import DocCard from '../components/DocCard.jsx';
import FolderCard from '../components/FolderCard.jsx';
import FolderSheet from '../components/FolderSheet.jsx';
import NewDocument from '../components/NewDocument.jsx';
import Sheet from '../components/Sheet.jsx';
import Icon from '../components/Icon.jsx';
import Thumb from '../components/Thumb.jsx';
import PersonSheet from '../components/PersonSheet.jsx';
import { documentWord } from '../lib/format.js';

// Раскрытые отделы помнятся, пока приложение открыто: вернулись из документа —
// отдел не захлопнулся. После нового запуска всё снова свёрнуто.
const openSections = new Set();

export default function Person() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { db, actions } = useDb();
  const { t } = useI18n();

  const [, setToggles] = useState(0);
  const [menu, setMenu] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newFolder, setNewFolder] = useState(null); // { type } — раздел для новой папки
  const [editingPerson, setEditingPerson] = useState(false);
  const [renaming, setRenaming] = useState(null); // раздел { typeId, label }

  const person = db.people.find((p) => p.id === id);
  if (!person) return <Navigate to="/" replace />;

  const docs = documentsOf(db, person.id);
  const folders = foldersOf(db, person.id);
  const groups = groupByType(db, docs, folders);

  // «Важное» открыто всегда, пока его не свернули сами.
  const isOpen = (typeId) => openSections.has(`${person.id}:${typeId}`) !== (typeId === '__pinned');
  function toggle(typeId) {
    const key = `${person.id}:${typeId}`;
    if (!openSections.delete(key)) openSections.add(key);
    setToggles((n) => n + 1);
  }
  const openSection = (typeId) => { if (!isOpen(typeId)) toggle(typeId); };

  const metaText = `${person.relation ? `${person.relation} · ` : ''}${
    docs.length === 0 ? tr('noDocs') : `${docs.length} ${documentWord(docs.length)}`
  }`;

  const openDoc = (d) => navigate(`/doc/${d.id}`, { state: { autoOpen: true } });
  const renderSection = (group) => (
    <div key={group.typeId} className="section" style={sectionColor(group.typeId)}>
      <div className="group-title" role="button" tabIndex={0} aria-expanded={isOpen(group.typeId)}
        onClick={() => toggle(group.typeId)}>
        {group.typeId === '__pinned'
          ? <Icon name="star" size={13} filled />
          : <DocIcon name={group.typeId} size={28} />}
        <span className="group-label">{group.label}</span>
        <span className="group-count">
          {group.items.length + docs.filter((d) => group.folders.some((x) => x.id === d.folderId)).length}
        </span>
        {group.typeId !== '__pinned' && (
          <button className="group-rename" onClick={(e) => { e.stopPropagation(); setRenaming(group); }} aria-label={t('renameSection')}>
            <Icon name="edit" size={15} />
          </button>
        )}
        {group.typeId !== '__pinned' && (
          <button className="group-rename" onClick={(e) => { e.stopPropagation(); setNewFolder({ type: group.typeId }); }} aria-label={t('newFolder')}>
            <Icon name="plus" size={15} />
          </button>
        )}
      </div>
      {isOpen(group.typeId) && (
        <>
          {group.folders.map((f) => <FolderCard key={f.id} folder={f} />)}
          <SortableList items={group.items} onReorder={actions.reorderDocuments}>
            {(doc) => <DocCard doc={doc} onOpen={openDoc} />}
          </SortableList>
        </>
      )}
    </div>
  );

  // Кнопки «назад» здесь нет нарочно — с этого экрана уходят только жестом
  // (или системной кнопкой назад), это ловит BackButtonRouter в App.jsx.
  return (
    <div className="screen">
      <div className="person-banner" style={personColor(db, person.id)}>
      <div className="person-top">
        <button className="icon-btn" onClick={() => setEditingPerson(true)} aria-label={tr('edit')}>
          <Icon name="edit" size={20} />
        </button>
      </div>

      <div className="person-hero-wrap">
        <div className="person-hero-frame">
          {person.avatarFileId
            ? <Thumb fileId={person.avatarFileId} alt="" className="person-hero-img" fallbackIcon="image" />
            : (person.name[0] || '?').toUpperCase()}
        </div>
        <div className="person-hero-name">{person.name}</div>
        <div className="person-hero-sub">{metaText}</div>
      </div>
      </div>

      <div className="screen-body">
        {docs.length === 0 && folders.length === 0 ? (
          <div className="empty">
            <div className="empty-icon"><DocIcon name="file" size={72} /></div>
            <div className="empty-title">{tr('noDocsTitle')}</div>
            <div className="empty-text">
              {tr('noDocsText')}
            </div>
          </div>
        ) : (
          <>
          {groups.some((g) => g.items.length > 1 && isOpen(g.typeId)) && <div className="sort-hint">{t('sortHint')}</div>}
          {groups.filter((g) => g.typeId === '__pinned').map(renderSection)}
          <SortableList
            className="main-list"
            handle=".group-title, .loose-doc .doc-card"
            items={mainLayout(groups, docs, person.mainOrder)}
            onReorder={(ids) => actions.reorderMain(person.id, ids)}
          >
            {(item) => (item.group
              ? renderSection(item.group)
              : <div className="loose-doc"><DocCard doc={item.doc} onOpen={openDoc} /></div>)}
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
          <button className="source-item" onClick={() => { setMenu(false); setNewFolder({ type: 'other', askType: true }); }}>
            <span className="source-icon"><DocIcon name="other" /></span>
            <span className="source-label">{t('addFolder')}</span>
          </button>
        </Sheet>
      )}

      {adding && <NewDocument personId={person.id} onClose={() => setAdding(false)} />}

      {newFolder && (
        <FolderSheet
          db={db}
          defaultType={newFolder.type}
          askType
          onSave={({ name, type }) => { actions.addFolder({ personId: person.id, type, name }); openSection(type); }}
          onClose={() => setNewFolder(null)}
        />
      )}

      {renaming && (
        <RenameSheet
          typeId={renaming.typeId}
          label={renaming.label}
          onSave={(name) => actions.renameType(renaming.typeId, name)}
          onClose={() => setRenaming(null)}
        />
      )}

      {editingPerson && (
        <PersonSheet
          person={person}
          docCount={docs.length}
          onSave={(data) => actions.updatePerson(person.id, data)}
          onRemove={() => { actions.removePerson(person.id); navigate('/'); }}
          onClose={() => setEditingPerson(false)}
        />
      )}
    </div>
  );
}
