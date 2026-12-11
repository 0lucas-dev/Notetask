((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const C = NT.constants || (typeof require === 'function' ? require('./constants.js') : {});
  const D = NT.dates || (typeof require === 'function' ? require('./dates.js') : {});

  let saveTimer = null;
  let pendingState = null;
  let saveErrorShown = false;
  let idbPromise = null;

  function openIdb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (idbPromise) return idbPromise;
    idbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(C.IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(C.IDB_STORE)) {
            db.createObjectStore(C.IDB_STORE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return idbPromise;
  }

  function writeIdb(jsonStr) {
    return openIdb().then(db => {
      if (!db) return;
      return new Promise(resolve => {
        try {
          const tx = db.transaction(C.IDB_STORE, 'readwrite');
          tx.objectStore(C.IDB_STORE).put({ raw: jsonStr, updatedAt: Date.now() }, C.IDB_KEY);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch {
          resolve(false);
        }
      });
    });
  }

  function readIdb() {
    return openIdb().then(db => {
      if (!db) return null;
      return new Promise(resolve => {
        try {
          const tx = db.transaction(C.IDB_STORE, 'readonly');
          const req = tx.objectStore(C.IDB_STORE).get(C.IDB_KEY);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch {
          resolve(null);
        }
      });
    });
  }

  function backupCorruptedData(raw, reason) {
    console.error('Notetask: não foi possível carregar os dados salvos.', reason);
    if (!raw || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(`${C.STORAGE_KEY}_backup_${Date.now()}`, raw);
    } catch { /* ignore */ }
  }

  function readRawLocal() {
    if (typeof localStorage === 'undefined') return null;
    try {
      return localStorage.getItem(C.STORAGE_KEY) || localStorage.getItem(C.LEGACY_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  function persistStateNow(stateObj) {
    const target = stateObj || pendingState;
    if (!target) return;
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    pendingState = null;

    target.updatedAt = Date.now();
    const serialized = JSON.stringify(target);

    // Always mirror to IndexedDB asynchronously (handles >5MB cleanly)
    writeIdb(serialized);

    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(C.STORAGE_KEY, serialized);
      saveErrorShown = false;
    } catch (err) {
      console.error('Notetask: falha ao salvar no localStorage (usando IndexedDB).', err);
      if (!saveErrorShown && NT.uiHelpers?.showToast) {
        saveErrorShown = true;
        NT.uiHelpers.showToast('Limite do localStorage atingido — dados salvos no IndexedDB. Considere exportar backup.');
      }
    }
  }

  function scheduleSave(stateObj, delay = 350) {
    pendingState = stateObj;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      persistStateNow(pendingState);
    }, delay);
  }

  function flushPendingSave() {
    if (pendingState) {
      persistStateNow(pendingState);
    }
  }

  function downloadTextFile(filename, content, mimeType = 'application/json;charset=utf-8') {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportBackupJson(stateObj) {
    const payload = {
      app: 'Notetask',
      version: 2,
      exportedAt: new Date().toISOString(),
      data: stateObj
    };
    const stamp = D.todayISO();
    downloadTextFile(`notetask-backup-${stamp}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  }

  function parseImportedBackup(rawText) {
    const parsed = JSON.parse(rawText);
    const candidate = parsed && typeof parsed === 'object' && parsed.data && Array.isArray(parsed.data.tasks)
      ? parsed.data
      : parsed;
    if (!candidate || typeof candidate !== 'object' || !Array.isArray(candidate.tasks)) {
      throw new Error('Arquivo de backup inválido: lista de tarefas não encontrada.');
    }
    return candidate;
  }

  function bindLifecyclePersistence(onExternalChange) {
    if (typeof window === 'undefined') return;

    window.addEventListener('beforeunload', flushPendingSave);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushPendingSave();
    });

    window.addEventListener('storage', e => {
      if (e.key === C.STORAGE_KEY && e.newValue && typeof onExternalChange === 'function') {
        onExternalChange(e.newValue);
      }
    });
  }

  const storage = {
    openIdb,
    readIdb,
    writeIdb,
    readRawLocal,
    backupCorruptedData,
    persistStateNow,
    scheduleSave,
    flushPendingSave,
    downloadTextFile,
    exportBackupJson,
    parseImportedBackup,
    bindLifecyclePersistence
  };

  NT.storage = storage;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = storage;
  }
})(typeof window !== 'undefined' ? window : globalThis);
