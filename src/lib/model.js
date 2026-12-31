import { tr } from './strings.js';
import { newId } from './ids.js';
import { DOC_TYPES, FALLBACK_TYPE } from './constants.js';

/**
 * Чистые функции над базой. Каждая возвращает новый объект и не трогает
 * переданный — состояние в React меняется только заменой ссылки.
 *
 * Db = { version, people[], documents[], customTypes[], folders[], typeNames{}, trash[] }
 * Folder = { id, personId, type, parentId|null, name, order, createdAt } — папка внутри раздела (типа), может быть вложенной
 * Person = { id, name, relation, avatarFileId, order, createdAt }
 * Document = { id, personId, type, title, note, expiryDate, pinned, order, createdAt, pages[] }
 * Page = { fileId, kind, mime, size, name, thumbId }
 */

export const DB_VERSION = 1;

export function emptyDb() {
  return { version: DB_VERSION, people: [], documents: [], customTypes: [], folders: [], trash: [] };
}

/** Все файлы документа: сами страницы и их миниатюры. */
function filesOfDocument(doc) {
  const ids = [];
  for (const page of doc.pages || []) {
    if (page.fileId) ids.push(page.fileId);
    if (page.thumbId) ids.push(page.thumbId);
  }
  return ids;
}

function renumber(items) {
  return items.map((item, index) => ({ ...item, order: index }));
}

// ── Люди ───────────────────────────────────────────────────────────────

export function addPerson(db, { name, relation = '', avatarFileId = null }) {
  const person = {
    id: newId('p'),
    name: (name || '').trim(),
    relation: relation.trim(),
    avatarFileId,
    order: db.people.length,
    createdAt: Date.now(),
  };
  return { ...db, people: [...db.people, person] };
}

export function updatePerson(db, id, patch) {
  return {
    ...db,
    people: db.people.map((p) => (p.id === id ? { ...p, ...patch } : p)),
  };
}

/** Удаляет человека. Его документы уходят в корзину вместе с именем владельца. */
export function removePerson(db, id, now = Date.now()) {
  const doomed = db.documents.filter((d) => d.personId === id);
  const person = db.people.find((p) => p.id === id);
  const orphanFileIds = person?.avatarFileId ? [person.avatarFileId] : [];

  return {
    db: {
      ...db,
      people: renumber(db.people.filter((p) => p.id !== id)),
      documents: db.documents.filter((d) => d.personId !== id),
      folders: (db.folders || []).filter((f) => f.personId !== id),
      trash: [...(db.trash || []), ...doomed.map((d) => trashed(d, person, now))],
    },
    orphanFileIds,
  };
}

/** delta = -1 (выше) или +1 (ниже). За границами списка ничего не меняет. */
export function movePerson(db, id, delta) {
  const sorted = [...db.people].sort((a, b) => a.order - b.order);
  const from = sorted.findIndex((p) => p.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= sorted.length) return db;

  const moved = [...sorted];
  [moved[from], moved[to]] = [moved[to], moved[from]];
  return { ...db, people: renumber(moved) };
}

/** Порядок отделов и вынесенных документов на экране человека. */
export function reorderMain(db, personId, ids) {
  return { ...db, people: db.people.map((p) => (p.id === personId ? { ...p, mainOrder: ids } : p)) };
}

// ── Документы ──────────────────────────────────────────────────────────

export function documentsOf(db, personId) {
  return db.documents.filter((d) => d.personId === personId);
}

export function addDocument(db, { personId, type, folderId = null, title, note = '', expiryDate = null, fields = {}, pages = [] }) {
  const doc = {
    id: newId('d'),
    personId,
    folderId,
    type: type || FALLBACK_TYPE,
    title: (title || '').trim(),
    note: note.trim(),
    expiryDate,
    fields,
    pinned: false,
    order: documentsOf(db, personId).length,
    createdAt: Date.now(),
    pages,
  };
  return { ...db, documents: [...db.documents, doc] };
}

export function updateDocument(db, id, patch) {
  return {
    ...db,
    documents: db.documents.map((d) => {
      if (d.id !== id) return d;
      const next = { ...d, ...patch };
      // Сменили человека или раздел — документ выходит из папки прежнего раздела.
      if (next.folderId && !('folderId' in patch)) {
        const folder = (db.folders || []).find((f) => f.id === next.folderId);
        if (!folder || folder.type !== next.type || folder.personId !== next.personId) next.folderId = null;
      }
      return next;
    }),
  };
}

/**
 * Новый порядок документов одного раздела. Остальные документы человека
 * остаются на своих местах, номера порядка перенумеровываются подряд.
 */
export function reorderDocuments(db, ids) {
  const first = db.documents.find((d) => d.id === ids[0]);
  if (!first) return db;
  const all = documentsOf(db, first.personId).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const queue = [...ids];
  const sequence = all.map((d) => (ids.includes(d.id) ? queue.shift() : d.id));
  const orderOf = new Map(sequence.map((id, i) => [id, i]));
  return {
    ...db,
    documents: db.documents.map((d) => (orderOf.has(d.id) ? { ...d, order: orderOf.get(d.id) } : d)),
  };
}

/** Сколько дней документ лежит в корзине, прежде чем стереться. */
export const TRASH_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

function trashed(doc, person, now) {
  return { ...doc, deletedAt: now, personName: person?.name || '', personRelation: person?.relation || '' };
}

export function removeDocument(db, id, now = Date.now()) {
  const doc = db.documents.find((d) => d.id === id);
  if (!doc) return db;
  const person = db.people.find((p) => p.id === doc.personId);
  return {
    ...db,
    documents: db.documents.filter((d) => d.id !== id),
    trash: [...(db.trash || []), trashed(doc, person, now)],
  };
}

/** Вернуть из корзины. Если человека уже нет — он создаётся заново с тем же id. */
export function restoreDocument(db, id) {
  const entry = (db.trash || []).find((d) => d.id === id);
  if (!entry) return db;
  const { deletedAt, personName, personRelation, ...doc } = entry;
  let people = db.people;
  if (!people.some((p) => p.id === doc.personId)) {
    people = [...people, {
      id: doc.personId, name: personName, relation: personRelation,
      avatarFileId: null, order: people.length, createdAt: Date.now(),
    }];
  }
  if (!(db.folders || []).some((f) => f.id === doc.folderId)) doc.folderId = null;
  return { ...db, people, documents: [...db.documents, doc], trash: db.trash.filter((d) => d.id !== id) };
}

/** Стереть из корзины навсегда записи, подходящие под условие. */
function purge(db, match) {
  const doomed = (db.trash || []).filter(match);
  if (!doomed.length) return { db, orphanFileIds: [] };
  return {
    db: { ...db, trash: db.trash.filter((d) => !match(d)) },
    orphanFileIds: doomed.flatMap(filesOfDocument),
  };
}

export const purgeDocument = (db, id) => purge(db, (d) => d.id === id);
export const emptyTrash = (db) => purge(db, () => true);
export const purgeExpired = (db, now = Date.now()) => purge(db, (d) => now - d.deletedAt >= TRASH_DAYS * DAY_MS);
export const trashDaysLeft = (entry, now = Date.now()) =>
  Math.max(0, Math.ceil(TRASH_DAYS - (now - entry.deletedAt) / DAY_MS));

export function togglePin(db, id) {
  return {
    ...db,
    documents: db.documents.map((d) => (d.id === id ? { ...d, pinned: !d.pinned } : d)),
  };
}

// ── Типы документов ────────────────────────────────────────────────────

export function addCustomType(db, label) {
  const type = { id: newId('t'), label: label.trim() };
  return { ...db, customTypes: [...db.customTypes, type] };
}

export function allTypes(db) {
  const names = db.typeNames || {};
  return [...DOC_TYPES.map((t) => ({ ...t, label: tr(`type_${t.id}`) })), ...(db.customTypes || [])]
    .map((t) => (names[t.id] ? { ...t, label: names[t.id] } : t));
}

/** Переименовать раздел. Пустое имя возвращает исходное название. */
export function renameType(db, typeId, label) {
  const typeNames = { ...(db.typeNames || {}) };
  const name = String(label || '').trim();
  const original = allTypes({ ...db, typeNames: {} }).find((t) => t.id === typeId);
  if (name && name !== original?.label) typeNames[typeId] = name;
  else delete typeNames[typeId];
  return { ...db, typeNames };
}

export function typeLabel(db, typeId) {
  const found = allTypes(db).find((t) => t.id === typeId);
  if (found) return found.label;
  return tr(`type_${FALLBACK_TYPE}`);
}

// ── Папки ──────────────────────────────────────────────────────────────

export function foldersOf(db, personId) {
  return (db.folders || []).filter((f) => f.personId === personId);
}

/** Вложенные папки одной папки (parentId) или корня раздела (parentId = null). */
export function childFolders(db, personId, type, parentId = null) {
  return foldersOf(db, personId)
    .filter((f) => f.type === type && (f.parentId || null) === parentId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/** Путь от корня раздела до папки включительно. */
export function folderPath(db, id) {
  const path = [];
  const seen = new Set();
  let current = (db.folders || []).find((f) => f.id === id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parentId ? db.folders.find((f) => f.id === current.parentId) : null;
  }
  return path;
}

export function addFolder(db, { personId, type, parentId = null, name }) {
  const folder = {
    id: newId('fo'),
    personId,
    type: type || FALLBACK_TYPE,
    parentId,
    name: (name || '').trim(),
    order: childFolders(db, personId, type || FALLBACK_TYPE, parentId).length,
    createdAt: Date.now(),
  };
  return { ...db, folders: [...(db.folders || []), folder] };
}

export function renameFolder(db, id, name) {
  const clean = String(name || '').trim();
  if (!clean) return db;
  return { ...db, folders: (db.folders || []).map((f) => (f.id === id ? { ...f, name: clean } : f)) };
}

/** Папка удаляется, а её документы и вложенные папки переходят на уровень выше. */
export function removeFolder(db, id) {
  const folder = (db.folders || []).find((f) => f.id === id);
  if (!folder) return db;
  const parentId = folder.parentId || null;
  return {
    ...db,
    folders: db.folders.filter((f) => f.id !== id).map((f) => (f.parentId === id ? { ...f, parentId } : f)),
    documents: db.documents.map((d) => (d.folderId === id ? { ...d, folderId: parentId } : d)),
  };
}

/** Сколько вложенных папок и документов внутри, считая все уровни. */
export function countInFolder(db, id) {
  let folders = 0;
  let docs = 0;
  const walk = (folderId) => {
    docs += db.documents.filter((d) => d.folderId === folderId).length;
    for (const f of (db.folders || []).filter((x) => x.parentId === folderId)) {
      folders += 1;
      walk(f.id);
    }
  };
  walk(id);
  return { folders, docs };
}
