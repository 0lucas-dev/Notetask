((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});

  function collectDom() {
    NT.dom = {
      layout: document.querySelector('.layout'),
      sidebar: document.getElementById('sidebar'),
      sidebarBackdrop: document.getElementById('sidebarBackdrop'),
      btnHideSidebar: document.getElementById('btnHideSidebar'),
      btnQuickSearch: document.getElementById('btnQuickSearch'),
      globalTodayCount: document.getElementById('global-today-count'),
      globalUpcomingCount: document.getElementById('global-upcoming-count'),
      navPages: document.getElementById('navPages'),
      btnAddPage: document.getElementById('btnAddPage'),
      btnAddPageBottom: document.getElementById('btnAddPageBottom'),
      newPageForm: document.getElementById('newPageForm'),
      newPageInput: document.getElementById('newPageInput'),
      btnExportBackup: document.getElementById('btnExportBackup'),
      btnImportBackup: document.getElementById('btnImportBackup'),
      importBackupInput: document.getElementById('importBackupInput'),
      btnToggleTheme: document.getElementById('btnToggleTheme'),
      themeLabel: document.getElementById('themeLabel'),

      listView: document.getElementById('listView'),
      taskPageView: document.getElementById('taskPageView'),

      viewTitleInput: document.getElementById('viewTitleInput'),
      viewTitleStatic: document.getElementById('viewTitleStatic'),
      pageViewTabs: document.getElementById('pageViewTabs'),
      searchInput: document.getElementById('searchInput'),
      btnSearchScope: document.getElementById('btnSearchScope'),
      sortSelect: document.getElementById('sortSelect'),
      activeFiltersBar: document.getElementById('activeFiltersBar'),

      addTaskForm: document.getElementById('addTaskForm'),
      newTaskTitle: document.getElementById('newTaskTitle'),
      newTaskPriority: document.getElementById('newTaskPriority'),
      newTaskDueBtn: document.getElementById('newTaskDueBtn'),
      newTaskDueLabel: document.getElementById('newTaskDueLabel'),

      taskList: document.getElementById('taskList'),
      subDrawer: document.getElementById('subDrawer'),
      subDrawerBackdrop: document.getElementById('subDrawerBackdrop'),
      addSubModalOverlay: document.getElementById('addSubModalOverlay'),
      addSubModalForm: document.getElementById('addSubModalForm'),
      btnAddSubClose: document.getElementById('btnAddSubClose'),
      btnAddSubCancel: document.getElementById('btnAddSubCancel'),
      pageNewSubTitle: document.getElementById('pageNewSubTitle'),
      pageNewSubTags: document.getElementById('pageNewSubTags'),
      pageNewSubDueBtn: document.getElementById('pageNewSubDueBtn'),
      pageNewSubRecurrence: document.getElementById('pageNewSubRecurrence'),
      confirmModalOverlay: document.getElementById('confirmModalOverlay'),
      confirmModalTitle: document.getElementById('confirmModalTitle'),
      confirmModalText: document.getElementById('confirmModalText'),
      btnConfirmCancel: document.getElementById('btnConfirmCancel'),
      btnConfirmOk: document.getElementById('btnConfirmOk'),
      cmdOverlay: document.getElementById('cmdOverlay'),
      cmdInput: document.getElementById('cmdInput'),
      cmdResults: document.getElementById('cmdResults'),
      formatToolbar: document.getElementById('formatToolbar'),
      fmtColorPanel: document.getElementById('fmtColorPanel'),
      fmtTextColors: document.getElementById('fmtTextColors'),
      fmtBgColors: document.getElementById('fmtBgColors'),
      fmtLinkPanel: document.getElementById('fmtLinkPanel'),
      fmtLinkInput: document.getElementById('fmtLinkInput'),
      fmtLinkApply: document.getElementById('fmtLinkApply'),
      blockMenuPortal: document.getElementById('blockMenuPortal'),
      blockSubmenuPortal: document.getElementById('blockSubmenuPortal'),
      calendarPortal: document.getElementById('calendarPortal'),
      toastWrap: document.getElementById('toastWrap')
    };
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const isHttp = window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isHttp) return;
    navigator.serviceWorker.register('./sw.js').catch(() => { /* ignore */ });
  }

  function bootstrap() {
    collectDom();

    // Bind all subsystems
    NT.blocks.bindBlockMenuPortals();
    NT.blocks.bindNotionBlockEditor(NT.dom.taskPageView, 'task');
    NT.blocks.bindNotionBlockEditor(NT.dom.subDrawer, 'drawer');
    NT.toolbar.bindFormatToolbar();
    NT.calendar.bindCalendarEvents();
    NT.commandPalette.bindCommandPalette();
    NT.events.bindAllEvents();

    // Lifecycle persistence + Cross-tab sync
    NT.storage.bindLifecyclePersistence(newRaw => {
      const synced = NT.store.loadStateFromRaw(newRaw);
      if (synced && (synced.updatedAt || 0) > (NT.state.updatedAt || 0)) {
        NT.state = synced;
        NT.render.renderAll();
        NT.uiHelpers.showToast('Dados sincronizados de outra aba');
      }
    });

    // URL Hash & Browser History (Back/Forward + Block Deep-Links)
    window.addEventListener('hashchange', () => {
      NT.store.applyHashToUi(window.location.hash);
      NT.render.renderAll();
    });

    // Apply initial hash if present (e.g. copied block link)
    NT.store.applyHashToUi(window.location.hash);
    NT.render.renderAll();

    // Hydrate from IndexedDB if it holds a newer snapshot than localStorage
    NT.storage.readIdb().then(record => {
      if (record && record.raw && (record.updatedAt || 0) > (NT.state.updatedAt || 0)) {
        const fromIdb = NT.store.loadStateFromRaw(record.raw);
        if (fromIdb) {
          NT.state = fromIdb;
          NT.store.applyHashToUi(window.location.hash);
          NT.render.renderAll();
        }
      }
    });

    registerServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})(typeof window !== 'undefined' ? window : globalThis);
