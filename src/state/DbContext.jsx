import { tr } from '../lib/strings.js';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { loadDb, saveDb, lastLoadError } from '../lib/db.js';
import { deleteBlobs } from '../lib/files.js';
import * as model from '../lib/model.js';

const DbContext = createContext(null);

/**
 * Единственное место, где живёт база. Любое действие: чистая функция модели
 * → сохранение на диск → удаление осиротевших файлов. Экраны не знают ни
 * про диск, ни про файлы.
 */
export function DbProvider({ children }) {
  const [db, setDb] = useState(null);
  const [warning, setWarning] = useState(null);
  const dbRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    loadDb().then((loaded) => {
      if (cancelled) return;
      const { db: clean, orphanFileIds } = model.purgeExpired(loaded);
      dbRef.current = clean;
      setDb(clean);
      setWarning(lastLoadError());
      if (orphanFileIds.length) saveDb(clean).then(() => deleteBlobs(orphanFileIds)).catch(() => {});
    });
    return () => { cancelled = true; };
  }, []);

  // После импорта резервной копии db.json на диске меняется в обход
  // commit() — значит и в памяти его нужно перечитать заново.
  async function reload() {
    const loaded = await loadDb();
    dbRef.current = loaded;
    setDb(loaded);
    setWarning(lastLoadError());
  }

  const actions = useMemo(() => {
    // Запись идёт через dbRef, а не через db из замыкания: два действия
    // подряд в одном кадре не должны затирать друг друга.
    const commit = (next, orphanFileIds = []) => {
      dbRef.current = next;
      setDb(next);
      saveDb(next).catch(() => setWarning(tr('saveFail')));
      if (orphanFileIds.length) deleteBlobs(orphanFileIds);
      return next;
    };
    const apply = (fn) => (...args) => commit(fn(dbRef.current, ...args));
    const applyWithFiles = (fn) => (...args) => {
      const { db: next, orphanFileIds } = fn(dbRef.current, ...args);
      return commit(next, orphanFileIds);
    };

    return {
      addPerson: apply(model.addPerson),
      updatePerson: apply(model.updatePerson),
      removePerson: applyWithFiles(model.removePerson),
      movePerson: apply(model.movePerson),
      reorderMain: apply(model.reorderMain),
      addDocument: apply(model.addDocument),
      updateDocument: apply(model.updateDocument),
      reorderDocuments: apply(model.reorderDocuments),
      removeDocument: apply(model.removeDocument),
      restoreDocument: apply(model.restoreDocument),
      purgeDocument: applyWithFiles(model.purgeDocument),
      emptyTrash: applyWithFiles(model.emptyTrash),
      togglePin: apply(model.togglePin),
      addCustomType: apply(model.addCustomType),
      renameType: apply(model.renameType),
      addFolder: apply(model.addFolder),
      renameFolder: apply(model.renameFolder),
      removeFolder: apply(model.removeFolder),
      dismissWarning: () => setWarning(null),
    };
  }, []);

  const value = useMemo(
    () => ({ db, ready: db !== null, warning, actions, reload }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db, warning, actions]
  );

  return <DbContext.Provider value={value}>{children}</DbContext.Provider>;
}

export function useDb() {
  const ctx = useContext(DbContext);
  if (!ctx) throw new Error('useDb вызван вне DbProvider');
  return ctx;
}
