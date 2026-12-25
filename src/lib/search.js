import { tr } from './strings.js';
import { DOC_TYPES } from './constants.js';
import { typeLabel, folderPath } from './model.js';

const PINNED_GROUP = '__pinned';

/** Всё, по чему документ можно найти, одной строкой в нижнем регистре. */
function haystack(db, doc, person) {
  return [
    ...folderPath(db, doc.folderId).map((f) => f.name),
    person?.name,
    person?.relation,
    doc.title,
    doc.note,
    ...Object.values(doc.fields || {}),
    typeLabel(db, doc.type),
  ].filter(Boolean).join(' ').toLowerCase();
}

export function searchDocuments(db, query) {
  const needle = (query || '').trim().toLowerCase();
  if (!needle) return [];

  const byId = new Map(db.people.map((p) => [p.id, p]));
  return db.documents
    .filter((doc) => haystack(db, doc, byId.get(doc.personId)).includes(needle))
    .map((doc) => ({ doc, person: byId.get(doc.personId) || null }));
}

/** Закреплённые — наверх, внутри — по порядку добавления. */
export function sortDocuments(docs) {
  return [...docs].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return (a.order ?? 0) - (b.order ?? 0);
  });
}

/**
 * Группы для экрана человека: сначала «Важное» (закреплённые),
 * затем типы в порядке справочника, свои типы — в конце.
 */
export function groupByType(db, docs, folders = []) {
  const groups = [];
  const pinned = docs.filter((d) => d.pinned);
  if (pinned.length) {
    groups.push({ typeId: PINNED_GROUP, label: tr('important'), items: sortDocuments(pinned), folders: [] });
  }

  // Документ из несуществующей папки остаётся виден в корне раздела.
  const folderIds = new Set(folders.map((f) => f.id));
  const inRoot = (d) => !d.folderId || !folderIds.has(d.folderId);
  const rest = docs.filter((d) => !d.pinned && inRoot(d));
  const roots = folders.filter((f) => !f.parentId);
  const order = [...DOC_TYPES.map((t) => t.id), ...(db.customTypes || []).map((t) => t.id)];
  const known = new Set(order);

  for (const typeId of order) {
    const items = rest.filter((d) => d.type === typeId);
    const own = roots.filter((f) => f.type === typeId).sort((x, y) => (x.order ?? 0) - (y.order ?? 0));
    if (!items.length && !own.length) continue;
    groups.push({ typeId, label: typeLabel(db, typeId), items: sortDocuments(items), folders: own });
  }

  // Документы и папки с типом, которого уже нет в справочнике, не должны исчезать.
  const orphans = rest.filter((d) => !known.has(d.type));
  const orphanFolders = roots.filter((f) => !known.has(f.type));
  if (orphans.length || orphanFolders.length) {
    const other = groups.find((g) => g.typeId === 'other');
    if (other) {
      other.items = sortDocuments([...other.items, ...orphans]);
      other.folders = [...other.folders, ...orphanFolders];
    } else {
      groups.push({ typeId: 'other', label: tr('type_other'), items: sortDocuments(orphans), folders: orphanFolders });
    }
  }

  return groups;
}

export function peopleSorted(db) {
  return [...db.people].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
