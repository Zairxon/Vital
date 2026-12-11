import { useState } from 'react';
import { useI18n } from '../lib/i18n.jsx';
import SortableList from './SortableList.jsx';
import { copyText, noteLines, noteValue } from '../lib/clipboard.js';

/**
 * Заметки документа: каждая отдельной строкой, нажатие копирует её целиком
 * (или только значение после «Название: »). С onReorder заметку можно
 * удержать и перетащить на другое место.
 */
export default function CopyNotes({ note, className = '', onReorder }) {
  const { t } = useI18n();
  const [done, setDone] = useState(null);
  const lines = noteLines(note);
  if (!lines.length) return null;

  async function copy(e, i, line) {
    e.stopPropagation();
    if (await copyText(noteValue(line))) {
      setDone(i);
      setTimeout(() => setDone((v) => (v === i ? null : v)), 1800);
    }
  }

  const row = ({ line, i }) => (
    <div className="note-line" role="button" tabIndex={0}
      onClick={(e) => copy(e, i, line)}
      onKeyDown={(e) => { if (e.key === 'Enter') copy(e, i, line); }}>
      <span className="note-text">{line}</span>
      {done === i && <span className="note-done">{t('copied')}</span>}
    </div>
  );
  const items = lines.map((line, i) => ({ id: String(i), line, i }));

  if (!onReorder) {
    return <div className={`note-list ${className}`}>{items.map((x) => <div key={x.id}>{row(x)}</div>)}</div>;
  }
  return (
    <SortableList
      nested
      className={`note-list ${className}`}
      items={items}
      onReorder={(ids) => { setDone(null); onReorder(ids.map((id) => lines[Number(id)]).join('\n')); }}
    >
      {row}
    </SortableList>
  );
}
