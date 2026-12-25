import { tr } from '../lib/strings.js';
import { PAGE_KINDS } from '../lib/constants.js';
import { pageWord } from '../lib/format.js';
import { useDb } from '../state/DbContext.jsx';
import CopyNotes from './CopyNote.jsx';
import { cardNote } from '../lib/fields.js';
import Icon from './Icon.jsx';
import Thumb from './Thumb.jsx';
import ExpiryBadge from './ExpiryBadge.jsx';

function DocThumb({ doc }) {
  const first = doc.pages[0];
  if (!first) return <div className="doc-thumb" />;
  if (first.kind === PAGE_KINDS.IMAGE) {
    return <Thumb className="doc-thumb" fileId={first.thumbId || first.fileId} alt={doc.title} fallbackIcon="image" />;
  }
  return (
    <div className="doc-thumb" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="file" size={22} />
    </div>
  );
}

/** Карточка документа в списке раздела или папки. */
export default function DocCard({ doc, onOpen }) {
  const { actions } = useDb();
  return (
    <button className="doc-card" onClick={() => onOpen(doc)}>
      <DocThumb doc={doc} />
      <div className="doc-info">
        <div className="doc-title">{doc.title}</div>
        <div className="doc-meta">
          {doc.pages.length === 0 ? tr('noPages') : `${doc.pages.length} ${pageWord(doc.pages.length)}`}
        </div>
        <CopyNotes note={cardNote(doc.fields, tr)} />
        <CopyNotes note={doc.note} onReorder={(note) => actions.updateDocument(doc.id, { note })} />
        <ExpiryBadge expiryDate={doc.expiryDate} />
      </div>
      {doc.pinned && <Icon name="star" size={16} filled style={{ color: 'var(--accent)' }} />}
    </button>
  );
}
