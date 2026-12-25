import { describe, it, expect } from 'vitest';
import {
  emptyDb, addPerson, updatePerson, removePerson, movePerson,
  addDocument, updateDocument, removeDocument, togglePin, addCustomType, restoreDocument, purgeExpired, emptyTrash,
  documentsOf, typeLabel, reorderDocuments, renameType, addFolder, removeFolder, folderPath, countInFolder, childFolders,
} from '../model.js';

const page = (fileId) => ({
  fileId, kind: 'image', mime: 'image/jpeg', size: 100,
  name: 'p.jpg', thumbId: fileId + '_t',
});

describe('люди', () => {
  it('добавляет человека с id и порядком', () => {
    const db = addPerson(emptyDb(), { name: 'Отец', relation: 'отец' });
    expect(db.people).toHaveLength(1);
    expect(db.people[0].name).toBe('Отец');
    expect(db.people[0].order).toBe(0);
    expect(db.people[0].id).toBeTruthy();
  });

  it('не меняет исходную базу', () => {
    const before = emptyDb();
    addPerson(before, { name: 'Мать' });
    expect(before.people).toHaveLength(0);
  });

  it('редактирует человека', () => {
    let db = addPerson(emptyDb(), { name: 'Мать' });
    db = updatePerson(db, db.people[0].id, { relation: 'мать' });
    expect(db.people[0].relation).toBe('мать');
    expect(db.people[0].name).toBe('Мать');
  });

  it('удаляет человека вместе с его документами и возвращает файлы на удаление', () => {
    let db = addPerson(emptyDb(), { name: 'Сын' });
    const pid = db.people[0].id;
    db = addDocument(db, { personId: pid, type: 'passport', title: 'Паспорт', pages: [page('f1')] });
    const res = removePerson(db, pid);
    expect(res.db.people).toHaveLength(0);
    expect(res.db.documents).toHaveLength(0);
    expect(res.orphanFileIds).toEqual([]);
    expect(res.db.trash).toHaveLength(1);
    const back = restoreDocument(res.db, res.db.trash[0].id);
    expect(back.people.map((p) => p.name)).toEqual(['Сын']);
    expect(back.documents).toHaveLength(1);
  });

  it('меняет порядок людей', () => {
    let db = addPerson(emptyDb(), { name: 'A' });
    db = addPerson(db, { name: 'B' });
    const bId = db.people[1].id;
    db = movePerson(db, bId, -1);
    expect(db.people.map((p) => p.name)).toEqual(['B', 'A']);
    expect(db.people.map((p) => p.order)).toEqual([0, 1]);
  });

  it('не ломает порядок на границах списка', () => {
    let db = addPerson(emptyDb(), { name: 'A' });
    db = movePerson(db, db.people[0].id, -1);
    expect(db.people.map((p) => p.name)).toEqual(['A']);
  });
});

describe('документы', () => {
  it('добавляет документ человеку', () => {
    let db = addPerson(emptyDb(), { name: 'Я' });
    const pid = db.people[0].id;
    db = addDocument(db, { personId: pid, type: 'birth', title: 'Свидетельство', pages: [page('f2')] });
    expect(db.documents[0].personId).toBe(pid);
    expect(db.documents[0].pinned).toBe(false);
    expect(db.documents[0].pages).toHaveLength(1);
  });

  it('отдаёт документы только запрошенного человека', () => {
    let db = addPerson(emptyDb(), { name: 'A' });
    db = addPerson(db, { name: 'B' });
    const [a, b] = db.people.map((p) => p.id);
    db = addDocument(db, { personId: a, type: 'other', title: 'док A', pages: [] });
    db = addDocument(db, { personId: b, type: 'other', title: 'док B', pages: [] });
    expect(documentsOf(db, a).map((d) => d.title)).toEqual(['док A']);
  });

  it('редактирует документ', () => {
    let db = addPerson(emptyDb(), { name: 'Я' });
    db = addDocument(db, { personId: db.people[0].id, type: 'other', title: 'Х', pages: [] });
    db = updateDocument(db, db.documents[0].id, { title: 'Объективка', type: 'objectivka' });
    expect(db.documents[0].title).toBe('Объективка');
    expect(db.documents[0].type).toBe('objectivka');
  });

  it('закрепляет и открепляет документ', () => {
    let db = addPerson(emptyDb(), { name: 'Я' });
    db = addDocument(db, { personId: db.people[0].id, type: 'other', title: 'Х', pages: [] });
    const id = db.documents[0].id;
    db = togglePin(db, id);
    expect(db.documents[0].pinned).toBe(true);
    db = togglePin(db, id);
    expect(db.documents[0].pinned).toBe(false);
  });

  it('удалённый документ лежит в корзине и восстанавливается', () => {
    let db = addPerson(emptyDb(), { name: 'Я' });
    db = addDocument(db, { personId: db.people[0].id, type: 'other', title: 'Х', pages: [page('a')] });
    const gone = removeDocument(db, db.documents[0].id);
    expect(gone.documents).toHaveLength(0);
    expect(gone.trash).toHaveLength(1);
    expect(restoreDocument(gone, gone.trash[0].id).documents[0].title).toBe('Х');
  });

  it('из корзины стирается вместе с файлами через 30 дней', () => {
    let db = addPerson(emptyDb(), { name: 'Я' });
    db = addDocument(db, { personId: db.people[0].id, type: 'other', title: 'Х', pages: [page('a')] });
    db = removeDocument(db, db.documents[0].id, 0);
    expect(purgeExpired(db, 29 * 86400000).orphanFileIds).toEqual([]);
    expect(purgeExpired(db, 30 * 86400000).orphanFileIds).toEqual(['a', 'a_t']);
    expect(emptyTrash(db).db.trash).toEqual([]);
  });
});

describe('свои типы документов', () => {
  it('добавляет тип и отдаёт его подпись', () => {
    const db = addCustomType(emptyDb(), 'Загранпаспорт');
    const custom = db.customTypes[0];
    expect(typeLabel(db, custom.id)).toBe('Загранпаспорт');
  });

  it('знает подписи встроенных типов', () => {
    expect(typeLabel(emptyDb(), 'passport')).toBe('Паспорт');
  });

  it('для неизвестного типа отдаёт «Другое»', () => {
    expect(typeLabel(emptyDb(), 'нет_такого')).toBe('Другое');
  });
});

describe('reorderDocuments', () => {
  it('меняет порядок внутри раздела, не трогая остальные документы', () => {
    const doc = (id, order, type) => ({ id, personId: 'p', type, order, pages: [] });
    const db = { documents: [doc('a', 0, 'x'), doc('b', 1, 'y'), doc('c', 2, 'x'), doc('z', 0, 'x')] };
    db.documents[3].personId = 'q';
    const next = reorderDocuments(db, ['c', 'a']);
    const order = Object.fromEntries(next.documents.map((d) => [d.id, d.order]));
    expect(order).toEqual({ c: 0, b: 1, a: 2, z: 0 });
  });
});

describe('renameType', () => {
  it('переименовывает раздел и возвращает прежнее имя пустой строкой', () => {
    const db = { customTypes: [] };
    const renamed = renameType(db, 'passport', ' Паспорта ');
    expect(typeLabel(renamed, 'passport')).toBe('Паспорта');
    expect(typeLabel(renameType(renamed, 'passport', ''), 'passport')).toBe('Паспорт');
  });
});

describe('папки', () => {
  const base = () => {
    let db = addPerson(emptyDb(), { name: 'Я' });
    const personId = db.people[0].id;
    db = addFolder(db, { personId, type: 'other', name: 'Коммуналка' });
    const parent = db.folders[0];
    db = addFolder(db, { personId, type: 'other', parentId: parent.id, name: 'Свет' });
    return { db, personId, parent, child: db.folders[1] };
  };

  it('строит путь и считает содержимое вложенных папок', () => {
    let { db, personId, child, parent } = base();
    db = addDocument(db, { personId, type: 'other', folderId: child.id, title: 'Квитанция', pages: [] });
    expect(folderPath(db, child.id).map((f) => f.name)).toEqual(['Коммуналка', 'Свет']);
    expect(countInFolder(db, parent.id)).toEqual({ folders: 1, docs: 1 });
    expect(childFolders(db, personId, 'other', null)).toHaveLength(1);
  });

  it('при удалении папки содержимое уходит на уровень выше', () => {
    let { db, personId, child, parent } = base();
    db = addDocument(db, { personId, type: 'other', folderId: child.id, title: 'Квитанция', pages: [] });
    db = removeFolder(db, parent.id);
    expect(db.folders).toHaveLength(1);
    expect(db.folders[0].parentId).toBeNull();
    db = removeFolder(db, child.id);
    expect(db.documents[0].folderId).toBeNull();
  });

  it('документ выходит из папки при смене раздела и человека, но не при переносе в другую папку', () => {
    let { db, personId, child, parent } = base();
    db = addDocument(db, { personId, type: 'other', folderId: child.id, title: 'Д', pages: [] });
    const id = db.documents[0].id;
    expect(updateDocument(db, id, { title: 'Е' }).documents[0].folderId).toBe(child.id);
    expect(updateDocument(db, id, { folderId: parent.id }).documents[0].folderId).toBe(parent.id);
    expect(updateDocument(db, id, { type: 'diploma' }).documents[0].folderId).toBeNull();
  });

  it('удаление человека удаляет его папки', () => {
    const { db, personId } = base();
    expect(removePerson(db, personId).db.folders).toEqual([]);
  });
});
