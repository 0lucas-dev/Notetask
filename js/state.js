((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const C = NT.constants;
  const D = NT.dates;
  const S = NT.sanitize;
  const ST = NT.storage;

  let uidCounter = 0;
  function uid(prefix = 'id') {
    uidCounter = (uidCounter + 1) % 1679616;
    return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  }

  function isPlainObject(v) {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  }

  function normalizeBlock(b) {
    let type = b.type === 'heading' ? 'h2' : b.type;
    if (!C.VALID_BLOCK_TYPES.has(type)) type = 'text';
    return {
      id: b.id || uid('blk'),
      type,
      html: typeof b.html === 'string' ? b.html : '',
      bodyHtml: typeof b.bodyHtml === 'string' ? b.bodyHtml : '',
      textColor: C.VALID_FMT_COLOR_KEYS.has(b.textColor) ? b.textColor : '',
      bgColor: C.VALID_FMT_COLOR_KEYS.has(b.bgColor) ? b.bgColor : '',
      open: Boolean(b.open),
      done: Boolean(b.done),
      wrap: b.wrap !== false
    };
  }

  function buildBlocksFromLegacy(owner) {
    const blocks = [];
    if (Array.isArray(owner.checklist) && owner.checklist.length > 0) {
      owner.checklist.filter(isPlainObject).forEach(c => {
        blocks.push(normalizeBlock({
          id: uid('blk'),
          type: 'todo',
          html: S.escapeHtml(c.text || ''),
          done: Boolean(c.done)
        }));
      });
    }
    if (owner.notes && String(owner.notes).trim()) {
      blocks.push(normalizeBlock({
        id: uid('blk'),
        type: 'text',
        html: S.formatStoredNotesHtml(owner.notes),
        done: false
      }));
    }
    if (blocks.length === 0) {
      blocks.push(normalizeBlock({ id: uid('blk'), type: 'text', html: '', done: false }));
    }
    return blocks;
  }

  function normalizeSubtask(sub) {
    const validBlocks = Array.isArray(sub.blocks) ? sub.blocks.filter(isPlainObject) : [];
    const blocks = validBlocks.length > 0
      ? validBlocks.map(normalizeBlock)
      : buildBlocksFromLegacy(sub);
    const repeatDays = Array.isArray(sub.repeatDays)
      ? [...new Set(sub.repeatDays.map(Number).filter(n => n >= 0 && n <= 6))].sort((a, b) => a - b)
      : [];
    const scheduledDates = Array.isArray(sub.scheduledDates)
      ? [...new Set(sub.scheduledDates.filter(d => C.ISO_DATE_RE.test(d)))].sort()
      : [];
    return {
      id: sub.id || uid('s'),
      title: String(sub.title ?? ''),
      done: Boolean(sub.done),
      dueDate: D.cleanISODate(sub.dueDate),
      recurrence: C.RECURRENCES[sub.recurrence] ? sub.recurrence : 'none',
      repeatDays,
      scheduledDates,
      tags: S.cleanTags(sub.tags),
      blocks
    };
  }

  function normalizeTask(t, pages, fallbackPageId, idx) {
    const rawBlocks = Array.isArray(t.blocks) ? t.blocks.filter(isPlainObject).map(normalizeBlock) : [];
    let blocks = rawBlocks;

    // Migrate legacy task.notes into task.blocks cleanly without losing content
    if (t.notes && String(t.notes).trim()) {
      const notesHtml = S.formatStoredNotesHtml(t.notes);
      const alreadyPresent = blocks.some(b => b.html === notesHtml);
      if (!alreadyPresent) {
        const hasOnlyEmptyBlock = blocks.length === 1 && blocks[0].type === 'text' && !blocks[0].html && !blocks[0].bodyHtml;
        if (hasOnlyEmptyBlock) {
          blocks[0].html = notesHtml;
        } else {
          blocks = [normalizeBlock({ id: uid('blk'), type: 'text', html: notesHtml, done: false }), ...blocks];
        }
      }
    }

    if (blocks.length === 0) {
      blocks = [normalizeBlock({ id: uid('blk'), type: 'text', html: '', done: false })];
    }

    const priority = C.PRIORITIES[t.priority] ? t.priority : 'none';

    return {
      id: t.id || uid('t'),
      pageId: pages.some(p => p.id === t.pageId) ? t.pageId : fallbackPageId,
      title: String(t.title ?? ''),
      dueDate: D.cleanISODate(t.dueDate),
      done: Boolean(t.done),
      priority,
      order: typeof t.order === 'number' ? t.order : idx,
      createdAt: Number(t.createdAt) || 0,
      recurrence: C.RECURRENCES[t.recurrence] ? t.recurrence : 'none',
      tags: S.cleanTags(t.tags),
      blocks,
      subtasks: Array.isArray(t.subtasks) ? t.subtasks.filter(isPlainObject).map(normalizeSubtask) : []
    };
  }

  function createInitialState() {
    const defaultPageId = 'page_default';
    return {
      theme: 'dark',
      themeManual: false,
      sidebarHidden: false,
      subtaskFilter: 'today',
      sortBy: 'manual',
      tagColors: {},
      updatedAt: Date.now(),
      pages: [
        { id: defaultPageId, name: 'Geral' }
      ],
      activePageId: defaultPageId,
      tasks: [
        normalizeTask({
          id: uid('t'),
          pageId: defaultPageId,
          title: 'Gerência Camila',
          dueDate: '',
          priority: 'medium',
          recurrence: 'none',
          tags: ['Gerência'],
          blocks: [{ id: uid('blk'), type: 'text', html: '', done: false }],
          done: false,
          subtasks: [
            { id: uid('s'), title: 'Alinhar demandas prioritárias da semana', done: false, dueDate: D.todayISO(), recurrence: 'weekly', tags: ['Reunião'] },
            { id: uid('s'), title: 'Enviar relatório de acompanhamento', done: false, dueDate: D.offsetISO(1), recurrence: 'weekly', tags: ['Relatório'] },
            { id: uid('s'), title: 'Revisar pendências anteriores', done: true, dueDate: D.todayISO(), recurrence: 'none', tags: [] }
          ],
          createdAt: Date.now() - 2000
        }, [{ id: defaultPageId, name: 'Geral' }], defaultPageId, 0)
      ]
    };
  }

  function hydrateStateObject(parsed) {
    if (!parsed || !Array.isArray(parsed.tasks)) return null;
    const rawPages = Array.isArray(parsed.pages) ? parsed.pages.filter(isPlainObject) : [];
    const pages = rawPages.length > 0
      ? rawPages.map(p => ({ id: p.id || uid('page'), name: String(p.name ?? '').trim() || 'Sem título' }))
      : [{ id: 'page_default', name: 'Geral' }];
    const fallbackPageId = pages[0].id;
    const activePageId = pages.some(p => p.id === parsed.activePageId) ? parsed.activePageId : fallbackPageId;

    const hydrated = {
      theme: parsed.themeManual ? (parsed.theme === 'light' ? 'light' : 'dark') : 'dark',
      themeManual: Boolean(parsed.themeManual),
      sidebarHidden: Boolean(parsed.sidebarHidden),
      subtaskFilter: C.SUBTASK_FILTERS[parsed.subtaskFilter] ? parsed.subtaskFilter : 'today',
      sortBy: C.SORT_MODES[parsed.sortBy] ? parsed.sortBy : 'manual',
      tagColors: parsed.tagColors && typeof parsed.tagColors === 'object' ? parsed.tagColors : {},
      updatedAt: Number(parsed.updatedAt) || 0,
      pages,
      activePageId,
      tasks: parsed.tasks.filter(isPlainObject).map((t, idx) => normalizeTask(t, pages, fallbackPageId, idx))
    };
    hydrated.tasks.forEach(syncTaskCompletionFromSubtasks);
    return hydrated;
  }

  function loadStateFromRaw(raw) {
    if (!raw) return createInitialState();
    try {
      const parsed = JSON.parse(raw);
      const hydrated = hydrateStateObject(parsed);
      if (!hydrated) {
        ST.backupCorruptedData(raw, 'formato inválido');
        return createInitialState();
      }
      return hydrated;
    } catch (err) {
      ST.backupCorruptedData(raw, err);
      return createInitialState();
    }
  }

  function syncTaskCompletionFromSubtasks(task) {
    const subs = task.subtasks || [];
    if (subs.length === 0) return;

    const todaySubs = subs.filter(s => D.isSubtaskForToday(s));
    if (todaySubs.length > 0) {
      task.done = todaySubs.every(s => s.done);
    } else {
      task.done = subs.every(s => s.done);
    }
  }

  const state = loadStateFromRaw(ST.readRawLocal());

  const ui = {
    globalView: null, // null | 'today' | 'upcoming'
    view: 'all', // all | today | completed
    search: '',
    searchGlobal: false,
    tagFilter: null,
    openTaskId: null,
    editingSubId: null,
    renamingPageId: null,
    blockMenu: null,
    focusedBlockKey: null,
    tagColorPicker: null,
    addingDrawerTag: false,
    newTaskDue: '',
    newTaskPriority: 'none',
    newSubDue: '',
    newSubDates: [],
    newSubRepeatDays: [],
    calendar: null,
    pendingConfirm: null,
    commandPaletteOpen: false,
    pendingHighlightBlockId: null
  };

  // Global Undo stack for structural actions (Ctrl+Z)
  const MAX_UNDO = 30;
  const undoStack = [];

  function cloneStateSnapshot() {
    return JSON.stringify(NT.state);
  }

  function pushUndo(label) {
    undoStack.push({ label, snapshot: cloneStateSnapshot() });
    if (undoStack.length > MAX_UNDO) undoStack.shift();
  }

  function undoLastAction() {
    if (undoStack.length === 0) {
      NT.uiHelpers?.showToast('Nada para desfazer');
      return false;
    }
    const entry = undoStack.pop();
    const restored = loadStateFromRaw(entry.snapshot);
    NT.state = restored;
    saveNow();
    NT.render?.renderAll();
    NT.uiHelpers?.showToast(`Desfeito: ${entry.label}`);
    return true;
  }

  function save(immediate = false) {
    if (immediate) {
      ST.persistStateNow(NT.state);
    } else {
      ST.scheduleSave(NT.state, 350);
    }
  }

  function saveNow() {
    ST.persistStateNow(NT.state);
  }

  // Tag color helpers
  function getTagColorKey(tag) {
    const lower = String(tag || '').trim().toLowerCase();
    const savedKey = NT.state?.tagColors?.[lower];
    if (savedKey && C.TAG_COLORS.some(c => c.key === savedKey)) {
      return savedKey;
    }
    let hash = 0;
    for (let i = 0; i < lower.length; i++) {
      hash = (hash * 31 + lower.charCodeAt(i)) >>> 0;
    }
    return C.TAG_COLORS[hash % C.TAG_COLORS.length].key;
  }

  function getTagStyleAttr(tag) {
    const key = getTagColorKey(tag);
    const entry = C.TAG_COLORS.find(c => c.key === key) || C.TAG_COLORS[0];
    const c = NT.state.theme === 'light' ? entry.light : entry.dark;
    return `--tag-bg:${c.bg};--tag-fg:${c.fg};--tag-border:${c.border}`;
  }

  function ensureTagColor(tag) {
    const lower = String(tag || '').trim().toLowerCase();
    if (!lower) return;
    if (!NT.state.tagColors) NT.state.tagColors = {};
    if (!NT.state.tagColors[lower]) {
      const randomEntry = C.TAG_COLORS[Math.floor(Math.random() * C.TAG_COLORS.length)];
      NT.state.tagColors[lower] = randomEntry.key;
    }
  }

  function setTagColor(tag, colorKey) {
    const lower = String(tag || '').trim().toLowerCase();
    if (!lower) return;
    if (!NT.state.tagColors) NT.state.tagColors = {};
    NT.state.tagColors[lower] = colorKey;
  }

  // Entity lookup helpers
  function getActivePage() {
    let page = NT.state.pages.find(p => p.id === NT.state.activePageId);
    if (!page) {
      if (!NT.state.pages.length) {
        NT.state.pages.push({ id: 'page_default', name: 'Geral' });
      }
      page = NT.state.pages[0];
      NT.state.activePageId = page.id;
    }
    return page;
  }

  function getPageById(id) {
    return NT.state.pages.find(p => p.id === id) || getActivePage();
  }

  function getPageTasks(pageId) {
    return NT.state.tasks.filter(t => t.pageId === pageId);
  }

  function getTask(id) {
    return NT.state.tasks.find(t => t.id === id) || null;
  }

  function blocksMatchQuery(blocks, q) {
    if (!Array.isArray(blocks) || !q) return false;
    return blocks.some(b =>
      S.stripHtml(b.html || '').toLowerCase().includes(q) ||
      S.stripHtml(b.bodyHtml || '').toLowerCase().includes(q)
    );
  }

  function taskMatchesQuery(t, q) {
    if (t.title.toLowerCase().includes(q)) return true;
    if ((t.tags || []).some(tag => tag.toLowerCase().includes(q))) return true;
    if (blocksMatchQuery(t.blocks, q)) return true;
    return (t.subtasks || []).some(s =>
      s.title.toLowerCase().includes(q) ||
      (s.tags || []).some(tag => tag.toLowerCase().includes(q)) ||
      blocksMatchQuery(s.blocks, q)
    );
  }

  function taskHasTag(t, tagLower) {
    if ((t.tags || []).some(tag => tag.toLowerCase() === tagLower)) return true;
    return (t.subtasks || []).some(s => (s.tags || []).some(tag => tag.toLowerCase() === tagLower));
  }

  function getGlobalTodayCount() {
    return NT.state.tasks.filter(t => !t.done && D.isTodayTask(t)).length;
  }

  function getGlobalUpcomingCount() {
    return NT.state.tasks.filter(t => D.isUpcomingTask(t, 7)).length;
  }

  function sortTaskList(list) {
    const mode = NT.state.sortBy || 'manual';
    return list.slice().sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (mode === 'dueDate') {
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate && !b.dueDate) return -1;
        if (!a.dueDate && b.dueDate) return 1;
      } else if (mode === 'priority') {
        const wa = C.PRIORITIES[a.priority]?.weight || 0;
        const wb = C.PRIORITIES[b.priority]?.weight || 0;
        if (wa !== wb) return wb - wa;
      } else if (mode === 'createdAt') {
        return (b.createdAt || 0) - (a.createdAt || 0);
      } else {
        // manual
        const oa = typeof a.order === 'number' ? a.order : 0;
        const ob = typeof b.order === 'number' ? b.order : 0;
        if (oa !== ob) return oa - ob;
      }
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }

  function getVisibleTasks() {
    let list;
    const searching = Boolean(ui.search.trim());

    if (ui.globalView === 'today') {
      list = NT.state.tasks.filter(t => D.isTodayTask(t));
    } else if (ui.globalView === 'upcoming') {
      list = NT.state.tasks.filter(t => D.isUpcomingTask(t, 7));
    } else if (searching && ui.searchGlobal) {
      list = NT.state.tasks.slice();
    } else {
      const activePage = getActivePage();
      list = getPageTasks(activePage.id);
    }

    if (!ui.globalView) {
      if (ui.view === 'today') {
        list = list.filter(t => D.isTodayTask(t));
      } else if (ui.view === 'completed') {
        list = list.filter(t => t.done);
      }
    }

    if (ui.tagFilter) {
      const tagLower = ui.tagFilter.toLowerCase();
      list = list.filter(t => taskHasTag(t, tagLower));
    }

    if (searching) {
      const q = ui.search.trim().toLowerCase();
      list = list.filter(t => taskMatchesQuery(t, q));
    }

    return sortTaskList(list);
  }

  function filterSubtasks(subtasks, filter) {
    const today = D.todayISO();
    if (filter === 'today') return subtasks.filter(s => D.isSubtaskForToday(s));
    if (filter === 'pending') return subtasks.filter(s => !s.done);
    if (filter === 'upcoming') return subtasks.filter(s => Boolean(s.dueDate && s.dueDate > today));
    if (filter === 'done') return subtasks.filter(s => s.done);
    return subtasks.slice();
  }

  function reindexTaskOrders(pageId) {
    let idx = 0;
    NT.state.tasks.forEach(t => {
      if (!pageId || t.pageId === pageId) {
        t.order = idx++;
      }
    });
  }

  // Hash routing & deep links
  let suppressHashSync = false;

  function buildCurrentHash() {
    const params = new URLSearchParams();
    if (ui.openTaskId) {
      params.set('task', ui.openTaskId);
      if (ui.editingSubId) params.set('sub', ui.editingSubId);
    } else if (ui.globalView) {
      params.set('view', ui.globalView);
    } else {
      params.set('page', getActivePage().id);
      if (ui.view && ui.view !== 'all') params.set('tab', ui.view);
    }
    return `#${params.toString()}`;
  }

  function syncHashFromUi(replace = false) {
    if (suppressHashSync || typeof window === 'undefined') return;
    const nextHash = buildCurrentHash();
    if (window.location.hash === nextHash) return;
    try {
      if (replace) {
        window.history.replaceState(null, '', nextHash);
      } else {
        window.history.pushState(null, '', nextHash);
      }
    } catch {
      window.location.hash = nextHash;
    }
  }

  function applyHashToUi(rawHash = typeof window !== 'undefined' ? window.location.hash : '') {
    const cleaned = String(rawHash || '').replace(/^#/, '');
    if (!cleaned) return false;

    const params = new URLSearchParams(cleaned);
    const taskId = params.get('task');
    const subId = params.get('sub');
    const scope = params.get('scope');
    const blockId = params.get('block');
    const pageId = params.get('page');
    const globalView = params.get('view');
    const tab = params.get('tab');

    suppressHashSync = true;
    try {
      if (taskId) {
        const task = getTask(taskId);
        if (task) {
          NT.state.activePageId = task.pageId;
          ui.globalView = null;
          ui.openTaskId = task.id;
          ui.editingSubId = null;
          if (subId && task.subtasks.some(s => s.id === subId)) {
            ui.editingSubId = subId;
          } else if (scope === 'drawer' && blockId) {
            const ownerSub = task.subtasks.find(s => (s.blocks || []).some(b => b.id === blockId));
            if (ownerSub) ui.editingSubId = ownerSub.id;
          }
          if (blockId) {
            ui.pendingHighlightBlockId = blockId;
          }
          return true;
        }
      }

      if (globalView === 'today' || globalView === 'upcoming') {
        ui.globalView = globalView;
        ui.openTaskId = null;
        ui.editingSubId = null;
        return true;
      }

      if (pageId && NT.state.pages.some(p => p.id === pageId)) {
        NT.state.activePageId = pageId;
        ui.globalView = null;
        ui.openTaskId = null;
        ui.editingSubId = null;
        ui.view = C.VIEW_LABELS[tab] ? tab : 'all';
        return true;
      }

      ui.openTaskId = null;
      ui.editingSubId = null;
      return false;
    } finally {
      suppressHashSync = false;
    }
  }

  NT.state = state;
  NT.ui = ui;
  NT.store = {
    uid,
    isPlainObject,
    normalizeBlock,
    normalizeSubtask,
    normalizeTask,
    createInitialState,
    hydrateStateObject,
    loadStateFromRaw,
    syncTaskCompletionFromSubtasks,
    pushUndo,
    undoLastAction,
    save,
    saveNow,
    getTagColorKey,
    getTagStyleAttr,
    ensureTagColor,
    setTagColor,
    getActivePage,
    getPageById,
    getPageTasks,
    getTask,
    blocksMatchQuery,
    taskMatchesQuery,
    getGlobalTodayCount,
    getGlobalUpcomingCount,
    getVisibleTasks,
    filterSubtasks,
    reindexTaskOrders,
    syncHashFromUi,
    applyHashToUi
  };
})(typeof window !== 'undefined' ? window : globalThis);
