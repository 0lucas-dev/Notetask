((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const D = NT.dates;
  const S = NT.sanitize;
  const M = NT.markdown;
  const ST = NT.storage;

  function isMobileViewport() {
    return window.matchMedia('(max-width: 780px)').matches;
  }

  function closeMobileMenu() {
    NT.dom.sidebar.classList.remove('open');
    NT.dom.sidebarBackdrop.classList.remove('open');
  }

  function handleShowSidebar() {
    if (isMobileViewport()) {
      NT.dom.sidebar.classList.add('open');
      NT.dom.sidebarBackdrop.classList.add('open');
    } else {
      NT.state.sidebarHidden = false;
      NT.store.saveNow();
      NT.render.renderSidebarVisibility();
    }
  }

  // Domain Actions
  function toggleTheme() {
    NT.state.theme = NT.state.theme === 'light' ? 'dark' : 'light';
    NT.state.themeManual = true;
    NT.store.saveNow();
    NT.render.renderAll();
  }

  function openPage(pageId) {
    NT.state.activePageId = pageId;
    NT.ui.globalView = null;
    NT.ui.view = 'all';
    NT.ui.openTaskId = null;
    NT.ui.editingSubId = null;
    NT.blocks.closeBlockMenu();
    NT.calendar.closeCalendar();
    NT.store.saveNow();
    NT.store.syncHashFromUi();
    closeMobileMenu();
    NT.render.renderAll();
  }

  function openGlobalView(viewName) {
    NT.ui.globalView = viewName;
    NT.ui.openTaskId = null;
    NT.ui.editingSubId = null;
    NT.blocks.closeBlockMenu();
    NT.calendar.closeCalendar();
    NT.store.syncHashFromUi();
    closeMobileMenu();
    NT.render.renderAll();
  }

  function openNewPageForm() {
    if (isMobileViewport()) handleShowSidebar();
    else if (NT.state.sidebarHidden) handleShowSidebar();
    NT.dom.newPageForm.hidden = false;
    NT.dom.newPageInput.value = '';
    NT.dom.newPageInput.focus();
  }

  function toggleTaskDone(task) {
    NT.store.pushUndo(task.done ? 'Reabrir tarefa' : 'Concluir tarefa');
    const willComplete = !task.done;
    const prevRecurrence = task.recurrence || 'none';
    task.done = willComplete;

    if (willComplete && prevRecurrence !== 'none') {
      const nextDue = D.getNextRecurrenceDate(task.dueDate, prevRecurrence);
      const nextTask = {
        id: NT.store.uid('t'),
        pageId: task.pageId || NT.store.getActivePage().id,
        title: task.title,
        dueDate: nextDue,
        priority: task.priority || 'none',
        order: -1,
        recurrence: prevRecurrence,
        tags: [...(task.tags || [])],
        blocks: (task.blocks || []).map(b => ({ ...b, id: NT.store.uid('blk'), done: false })),
        done: false,
        subtasks: task.subtasks.map(s => ({
          ...s,
          id: NT.store.uid('s'),
          tags: [...(s.tags || [])],
          blocks: (s.blocks || []).map(b => ({ ...b, id: NT.store.uid('blk'), done: false })),
          done: false
        })),
        createdAt: Date.now()
      };
      task.recurrence = 'none';
      NT.state.tasks.unshift(nextTask);
      NT.store.reindexTaskOrders(nextTask.pageId);
      NT.store.saveNow();
      NT.render.renderAll();
      NT.uiHelpers.showToast(`Próxima ocorrência agendada para ${D.formatDateLabel(nextDue)}`, () => {
        NT.store.undoLastAction();
      });
      return;
    }

    NT.store.saveNow();
    NT.render.renderAll();
  }

  function deleteTaskById(taskId) {
    const idx = NT.state.tasks.findIndex(t => t.id === taskId);
    if (idx === -1) return;
    NT.store.pushUndo('Excluir tarefa');
    NT.state.tasks.splice(idx, 1);
    if (NT.ui.openTaskId === taskId) {
      NT.ui.openTaskId = null;
      NT.ui.editingSubId = null;
      NT.store.syncHashFromUi();
    }
    NT.store.saveNow();
    NT.render.renderAll();
    NT.uiHelpers.showToast('Tarefa excluída', () => NT.store.undoLastAction());
  }

  function openTaskPage(taskId) {
    const task = NT.store.getTask(taskId);
    if (!task) return;
    NT.state.activePageId = task.pageId;
    NT.ui.openTaskId = taskId;
    NT.ui.editingSubId = null;
    NT.blocks.closeBlockMenu();
    NT.calendar.closeCalendar();
    NT.store.syncHashFromUi();
    NT.render.renderAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function closeTaskPage() {
    NT.ui.openTaskId = null;
    NT.ui.editingSubId = null;
    closeAddSubModal();
    NT.blocks.closeBlockMenu();
    NT.calendar.closeCalendar();
    NT.store.syncHashFromUi();
    NT.render.renderAll();
  }

  function openSubDrawer(subId) {
    NT.ui.editingSubId = subId;
    NT.ui.focusedBlockKey = null;
    NT.ui.addingDrawerTag = false;
    NT.blocks.closeBlockMenu();
    NT.store.syncHashFromUi(true);
    NT.render.renderSubDrawer();
    NT.dom.subDrawer.querySelector('[data-drawer-edit="title"]')?.focus();
  }

  function closeSubDrawer() {
    NT.ui.editingSubId = null;
    NT.ui.focusedBlockKey = null;
    NT.ui.addingDrawerTag = false;
    NT.blocks.closeBlockMenu();
    NT.calendar.closeCalendar();
    NT.store.syncHashFromUi(true);
    NT.render.renderSubDrawer();
  }

  function toggleSubtaskDone(task, sub) {
    NT.store.pushUndo(sub.done ? 'Reabrir subtarefa' : 'Concluir subtarefa');
    const willComplete = !sub.done;
    const prevRec = sub.recurrence || 'none';
    const prevRepeatDays = [...(sub.repeatDays || [])];
    const prevScheduled = [...(sub.scheduledDates || [])];
    sub.done = willComplete;

    if (willComplete && prevRec !== 'none') {
      const nextDue = D.getNextRecurrenceDate(sub.dueDate, prevRec, prevRepeatDays);
      const nextSub = {
        id: NT.store.uid('s'),
        title: sub.title,
        done: false,
        dueDate: nextDue,
        recurrence: prevRec,
        repeatDays: prevRepeatDays,
        scheduledDates: [],
        tags: [...(sub.tags || [])],
        blocks: (sub.blocks || []).map(b => ({ ...b, id: NT.store.uid('blk'), done: false }))
      };
      sub.recurrence = 'none';
      sub.repeatDays = [];
      task.subtasks.unshift(nextSub);
      NT.store.syncTaskCompletionFromSubtasks(task);
      NT.store.saveNow();
      NT.render.renderAll();
      NT.uiHelpers.showToast(`Subtarefa recorrente agendada para ${D.formatDateLabel(nextDue)}`, () => NT.store.undoLastAction());
      return;
    }

    if (willComplete && prevScheduled.length > 0) {
      const [nextDue, ...restDates] = prevScheduled;
      const nextSub = {
        id: NT.store.uid('s'),
        title: sub.title,
        done: false,
        dueDate: nextDue,
        recurrence: 'none',
        repeatDays: [],
        scheduledDates: restDates,
        tags: [...(sub.tags || [])],
        blocks: (sub.blocks || []).map(b => ({ ...b, id: NT.store.uid('blk'), done: false }))
      };
      sub.scheduledDates = [];
      task.subtasks.unshift(nextSub);
      NT.store.syncTaskCompletionFromSubtasks(task);
      NT.store.saveNow();
      NT.render.renderAll();
      NT.uiHelpers.showToast(`Próximo dia agendado: ${D.formatDateLabel(nextDue)}`, () => NT.store.undoLastAction());
      return;
    }

    NT.store.syncTaskCompletionFromSubtasks(task);
    NT.store.saveNow();
    NT.render.renderAll();
  }

  function openAddSubModal() {
    if (!NT.store.getTask(NT.ui.openTaskId)) return;
    NT.blocks.closeBlockMenu();
    NT.calendar.closeCalendar();
    NT.ui.newSubDue = '';
    NT.ui.newSubDates = [];
    NT.ui.newSubRepeatDays = [];
    NT.dom.pageNewSubTitle.value = '';
    NT.dom.pageNewSubTags.value = '';
    NT.dom.pageNewSubRecurrence.innerHTML = NT.render.recurrenceOptionsHtml('none');
    NT.dom.pageNewSubRecurrence.value = 'none';
    NT.dom.pageNewSubDueBtn.classList.remove('has-value');
    const dueSpan = NT.dom.pageNewSubDueBtn.querySelector('span');
    if (dueSpan) dueSpan.textContent = 'Escolher dias';
    NT.dom.addSubModalOverlay.hidden = false;
    setTimeout(() => NT.dom.pageNewSubTitle.focus(), 10);
  }

  function closeAddSubModal() {
    if (NT.ui.calendar?.target === 'new-sub') {
      NT.calendar.closeCalendar();
    }
    NT.ui.newSubDue = '';
    NT.ui.newSubDates = [];
    NT.ui.newSubRepeatDays = [];
    NT.dom.addSubModalOverlay.hidden = true;
  }

  function openConfirmModal(title, message, onConfirm) {
    NT.ui.pendingConfirm = onConfirm;
    NT.dom.confirmModalTitle.textContent = title;
    NT.dom.confirmModalText.textContent = message;
    NT.dom.confirmModalOverlay.hidden = false;
    setTimeout(() => NT.dom.btnConfirmOk.focus(), 10);
  }

  function closeConfirmModal() {
    NT.ui.pendingConfirm = null;
    NT.dom.confirmModalOverlay.hidden = true;
  }

  function exportBackup() {
    ST.flushPendingSave();
    ST.exportBackupJson(NT.state);
    NT.uiHelpers.showToast('Backup JSON exportado!');
  }

  function triggerImportBackup() {
    NT.dom.importBackupInput.value = '';
    NT.dom.importBackupInput.click();
  }

  function slugify(str) {
    return String(str || 'notetask')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'notetask';
  }

  function exportTaskMarkdown(task) {
    const page = NT.store.getPageById(task.pageId);
    const md = M.exportTaskToMarkdown(task, page.name);
    ST.downloadTextFile(`${slugify(task.title)}.md`, md, 'text/markdown;charset=utf-8');
    NT.uiHelpers.showToast('Tarefa exportada em Markdown!');
  }

  function exportActivePageMarkdown() {
    const page = NT.store.getActivePage();
    const tasks = NT.store.getPageTasks(page.id);
    const md = M.exportPageToMarkdown(page, tasks);
    ST.downloadTextFile(`${slugify(page.name)}.md`, md, 'text/markdown;charset=utf-8');
    NT.uiHelpers.showToast(`Página "${page.name}" exportada em Markdown!`);
  }

  function submitPageNewSubtask() {
    const task = NT.store.getTask(NT.ui.openTaskId);
    if (!task) return;
    const titleEl = NT.dom.pageNewSubTitle;
    const tagsEl = NT.dom.pageNewSubTags;
    const recEl = NT.dom.pageNewSubRecurrence;
    const title = titleEl?.value.trim();
    if (!title) {
      titleEl?.focus();
      return;
    }

    let recurrence = recEl?.value || 'none';
    const repeatDays = recurrence === 'custom_days' || (recurrence === 'none' && NT.ui.newSubRepeatDays.length > 0)
      ? [...NT.ui.newSubRepeatDays]
      : [];
    if (repeatDays.length > 0) recurrence = 'custom_days';

    const sortedPicked = [...new Set([NT.ui.newSubDue, ...NT.ui.newSubDates].filter(Boolean))].sort();
    let dueDate = sortedPicked[0] || '';
    const scheduledDates = sortedPicked.slice(1);

    if (!dueDate) {
      dueDate = recurrence !== 'none'
        ? D.getDefaultDueDateForRecurrence(recurrence, repeatDays)
        : (NT.state.subtaskFilter === 'today' ? D.todayISO() : '');
    }

    const tags = [];
    const parsedTags = S.parseTagList(tagsEl?.value);
    S.addUniqueTags(tags, parsedTags);
    parsedTags.forEach(NT.store.ensureTagColor);

    NT.store.pushUndo('Adicionar subtarefa');
    task.subtasks.push({
      id: NT.store.uid('s'),
      title,
      done: false,
      dueDate,
      recurrence,
      repeatDays,
      scheduledDates,
      tags,
      blocks: [NT.store.normalizeBlock({ id: NT.store.uid('blk'), type: 'text' })]
    });

    closeAddSubModal();
    NT.store.syncTaskCompletionFromSubtasks(task);
    NT.store.saveNow();
    NT.render.renderAll();
  }

  function commitRenamePage(pageId, newName) {
    if (!pageId || NT.ui.renamingPageId !== pageId) return;
    const page = NT.state.pages.find(p => p.id === pageId);
    NT.ui.renamingPageId = null;
    if (page && newName.trim()) {
      page.name = newName.trim();
      NT.store.saveNow();
    }
    NT.render.renderAll();
  }

  // Modal focus trap helper
  function trapFocusInModal(e, containerEl) {
    if (e.key !== 'Tab' || !containerEl || containerEl.hidden) return;
    const focusables = [...containerEl.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
      .filter(el => el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function bindAllEvents() {
    // Global clicks (sidebar toggle, tag color picker, clear tag filter)
    document.addEventListener('click', e => {
      if (e.target.closest('[data-toggle-sidebar]')) {
        handleShowSidebar();
        return;
      }

      if (e.target.closest('#btnClearTagFilter')) {
        NT.ui.tagFilter = null;
        NT.render.renderAll();
        return;
      }

      const pickColorBtn = e.target.closest('[data-pick-tag-color]');
      if (pickColorBtn) {
        e.stopPropagation();
        const tag = pickColorBtn.dataset.tag;
        const colorKey = pickColorBtn.dataset.pickTagColor;
        NT.store.setTagColor(tag, colorKey);
        NT.ui.tagColorPicker = null;
        NT.store.saveNow();
        NT.render.renderAll();
        return;
      }

      if (
        NT.ui.tagColorPicker &&
        !e.target.closest('[data-tag-popover]') &&
        !e.target.closest('[data-action="open-task-tag-color"]') &&
        !e.target.closest('[data-drawer-action="open-tag-color"]')
      ) {
        NT.ui.tagColorPicker = null;
        NT.render.renderAll();
      }
    });

    NT.dom.btnHideSidebar.addEventListener('click', () => {
      if (isMobileViewport()) {
        closeMobileMenu();
      } else {
        NT.state.sidebarHidden = true;
        NT.store.saveNow();
        NT.render.renderSidebarVisibility();
      }
    });

    NT.dom.sidebarBackdrop.addEventListener('click', closeMobileMenu);
    NT.dom.btnQuickSearch?.addEventListener('click', () => NT.commandPalette.open());
    NT.dom.btnAddPage.addEventListener('click', openNewPageForm);
    NT.dom.btnAddPageBottom.addEventListener('click', openNewPageForm);

    // Global views in sidebar
    document.querySelectorAll('[data-open-global]').forEach(btn => {
      btn.addEventListener('click', () => openGlobalView(btn.dataset.openGlobal));
    });

    // Sidebar footer backup/import/theme
    NT.dom.btnExportBackup?.addEventListener('click', exportBackup);
    NT.dom.btnImportBackup?.addEventListener('click', triggerImportBackup);
    NT.dom.importBackupInput?.addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const importedRaw = ST.parseImportedBackup(String(reader.result || ''));
          const hydrated = NT.store.hydrateStateObject(importedRaw);
          if (!hydrated) throw new Error('Estrutura de dados inválida.');
          openConfirmModal(
            'Importar backup?',
            `Substituir os dados atuais por ${hydrated.pages.length} página(s) e ${hydrated.tasks.length} tarefa(s)? (Você poderá desfazer com Ctrl+Z.)`,
            () => {
              NT.store.pushUndo('Importar backup');
              NT.state = hydrated;
              NT.ui.openTaskId = null;
              NT.ui.editingSubId = null;
              NT.ui.globalView = null;
              NT.store.saveNow();
              NT.store.syncHashFromUi(true);
              NT.render.renderAll();
              NT.uiHelpers.showToast('Backup importado com sucesso!');
            }
          );
        } catch (err) {
          NT.uiHelpers.showToast(err.message || 'Erro ao ler o arquivo de backup.');
        }
      };
      reader.readAsText(file);
    });

    NT.dom.btnToggleTheme.addEventListener('click', toggleTheme);

    // New page form
    NT.dom.newPageForm.addEventListener('submit', e => {
      e.preventDefault();
      const name = NT.dom.newPageInput.value.trim();
      if (!name) return;
      NT.store.pushUndo('Criar página');
      const newPage = { id: NT.store.uid('page'), name };
      NT.state.pages.push(newPage);
      NT.dom.newPageInput.value = '';
      NT.dom.newPageForm.hidden = true;
      openPage(newPage.id);
      NT.dom.newTaskTitle.focus();
    });

    NT.dom.newPageInput.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        NT.dom.newPageForm.hidden = true;
        NT.dom.newPageInput.value = '';
      }
    });

    NT.dom.newPageInput.addEventListener('blur', () => {
      if (!NT.dom.newPageInput.value.trim()) {
        NT.dom.newPageForm.hidden = true;
      }
    });

    // Sidebar pages click, rename, delete, drag-and-drop reorder
    NT.dom.navPages.addEventListener('click', e => {
      const delBtn = e.target.closest('[data-delete-page]');
      if (delBtn) {
        e.stopPropagation();
        const pageId = delBtn.dataset.deletePage;
        const page = NT.state.pages.find(p => p.id === pageId);
        if (!page) return;
        const count = NT.store.getPageTasks(pageId).length;
        const msg = count > 0
          ? `Tem certeza que deseja excluir a página "${page.name}" e as ${count} ${count === 1 ? 'tarefa' : 'tarefas'} dentro dela?`
          : `Tem certeza que deseja excluir a página "${page.name}"?`;
        openConfirmModal('Excluir página?', msg, () => {
          NT.store.pushUndo('Excluir página');
          NT.state.pages = NT.state.pages.filter(p => p.id !== pageId);
          NT.state.tasks = NT.state.tasks.filter(t => t.pageId !== pageId);
          if (NT.state.pages.length === 0) {
            NT.state.pages.push({ id: NT.store.uid('page'), name: 'Geral' });
          }
          if (NT.state.activePageId === pageId) {
            NT.state.activePageId = NT.state.pages[0].id;
            NT.ui.openTaskId = null;
            NT.ui.editingSubId = null;
            NT.blocks.closeBlockMenu();
          }
          NT.store.saveNow();
          NT.store.syncHashFromUi();
          NT.render.renderAll();
          NT.uiHelpers.showToast('Página excluída', () => NT.store.undoLastAction());
        });
        return;
      }

      const renBtn = e.target.closest('[data-rename-page]');
      if (renBtn) {
        e.stopPropagation();
        NT.ui.renamingPageId = renBtn.dataset.renamePage;
        NT.render.renderSidebar();
        const inp = NT.dom.navPages.querySelector('[data-rename-page-input]');
        inp?.focus();
        inp?.select();
        return;
      }

      const openBtn = e.target.closest('[data-open-page]');
      if (!openBtn) return;
      openPage(openBtn.dataset.openPage);
    });

    NT.dom.navPages.addEventListener('keydown', e => {
      if (!e.target.hasAttribute('data-rename-page-input')) return;
      const pageId = e.target.closest('[data-page-id]')?.dataset.pageId;
      if (e.key === 'Enter') {
        e.preventDefault();
        commitRenamePage(pageId, e.target.value);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        NT.ui.renamingPageId = null;
        NT.render.renderSidebar();
      }
    });

    NT.dom.navPages.addEventListener('focusout', e => {
      if (!e.target.hasAttribute('data-rename-page-input')) return;
      const pageId = e.target.closest('[data-page-id]')?.dataset.pageId;
      commitRenamePage(pageId, e.target.value);
    });

    // Drag-and-drop reorder pages
    let draggedPageId = null;
    NT.dom.navPages.addEventListener('dragstart', e => {
      const li = e.target.closest('.page-nav-item[data-page-id]');
      if (!li || e.target.closest('input')) return;
      draggedPageId = li.dataset.pageId;
      li.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `page:${draggedPageId}`);
    });
    NT.dom.navPages.addEventListener('dragend', () => {
      draggedPageId = null;
      NT.dom.navPages.querySelectorAll('.dragging, .drag-over').forEach(n => n.classList.remove('dragging', 'drag-over'));
    });
    NT.dom.navPages.addEventListener('dragover', e => {
      const li = e.target.closest('.page-nav-item[data-page-id]');
      if (!li || !draggedPageId || li.dataset.pageId === draggedPageId) return;
      e.preventDefault();
      NT.dom.navPages.querySelectorAll('.drag-over').forEach(n => { if (n !== li) n.classList.remove('drag-over'); });
      li.classList.add('drag-over');
    });
    NT.dom.navPages.addEventListener('drop', e => {
      const targetLi = e.target.closest('.page-nav-item[data-page-id]');
      if (!targetLi || !draggedPageId) return;
      e.preventDefault();
      const fromIdx = NT.state.pages.findIndex(p => p.id === draggedPageId);
      const toIdx = NT.state.pages.findIndex(p => p.id === targetLi.dataset.pageId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
      NT.store.pushUndo('Reordenar páginas');
      const [moved] = NT.state.pages.splice(fromIdx, 1);
      NT.state.pages.splice(toIdx, 0, moved);
      NT.store.saveNow();
      NT.render.renderSidebar();
    });

    // Header events
    NT.dom.viewTitleInput.addEventListener('input', e => {
      const page = NT.store.getActivePage();
      const val = e.target.value.trim();
      if (val) {
        page.name = val;
        NT.store.save();
        NT.render.renderSidebar();
      }
    });

    NT.dom.viewTitleInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        NT.dom.viewTitleInput.blur();
      }
    });

    NT.dom.viewTitleInput.addEventListener('blur', () => {
      const page = NT.store.getActivePage();
      if (NT.dom.viewTitleInput.value.trim() !== page.name) {
        NT.dom.viewTitleInput.value = page.name;
      }
    });

    NT.dom.pageViewTabs.addEventListener('click', e => {
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      NT.ui.view = btn.dataset.view;
      NT.store.syncHashFromUi(true);
      NT.render.renderAll();
    });

    NT.dom.searchInput.addEventListener('input', e => {
      NT.ui.search = e.target.value;
      NT.render.renderHeader();
      NT.render.renderTasks(NT.store.getVisibleTasks());
    });

    NT.dom.btnSearchScope?.addEventListener('click', () => {
      NT.ui.searchGlobal = !NT.ui.searchGlobal;
      NT.render.renderHeader();
      NT.render.renderTasks(NT.store.getVisibleTasks());
    });

    NT.dom.sortSelect?.addEventListener('change', e => {
      NT.state.sortBy = e.target.value;
      NT.store.saveNow();
      NT.render.renderTasks(NT.store.getVisibleTasks());
    });

    NT.dom.newTaskPriority?.addEventListener('change', e => {
      NT.ui.newTaskPriority = e.target.value;
    });

    // Add task form
    NT.dom.addTaskForm.addEventListener('submit', e => {
      e.preventDefault();
      const title = NT.dom.newTaskTitle.value.trim();
      if (!title) {
        NT.dom.newTaskTitle.focus();
        return;
      }
      NT.store.pushUndo('Adicionar tarefa');
      const dueDate = NT.ui.newTaskDue || (NT.ui.globalView === 'today' || NT.ui.view === 'today' ? D.todayISO() : '');
      const pageId = NT.store.getActivePage().id;
      const task = {
        id: NT.store.uid('t'),
        pageId,
        title,
        dueDate,
        priority: NT.ui.newTaskPriority || 'none',
        order: -1,
        recurrence: 'none',
        tags: NT.ui.tagFilter ? [NT.ui.tagFilter] : [],
        blocks: [NT.store.normalizeBlock({ id: NT.store.uid('blk'), type: 'text' })],
        done: !NT.ui.globalView && NT.ui.view === 'completed',
        subtasks: [],
        createdAt: Date.now()
      };
      NT.state.tasks.unshift(task);
      NT.store.reindexTaskOrders(pageId);
      NT.dom.newTaskTitle.value = '';
      NT.ui.newTaskDue = '';
      NT.ui.newTaskPriority = 'none';
      NT.calendar.closeCalendar();
      NT.store.saveNow();
      NT.render.renderAll();
    });

    // Task list clicks + drag-and-drop reorder
    NT.dom.taskList.addEventListener('click', e => {
      const card = e.target.closest('.task-card');
      if (!card) return;
      const task = NT.store.getTask(card.dataset.taskId);
      if (!task) return;

      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;

      if (actionEl.dataset.action === 'toggle-done') {
        e.stopPropagation();
        toggleTaskDone(task);
      } else if (actionEl.dataset.action === 'filter-tag') {
        e.stopPropagation();
        const tag = actionEl.dataset.tag;
        NT.ui.tagFilter = NT.ui.tagFilter?.toLowerCase() === tag.toLowerCase() ? null : tag;
        NT.render.renderAll();
      } else if (actionEl.dataset.action === 'open-page') {
        openTaskPage(task.id);
      }
    });

    let draggedTaskId = null;
    NT.dom.taskList.addEventListener('dragstart', e => {
      const card = e.target.closest('.task-card[draggable="true"]');
      if (!card) return;
      draggedTaskId = card.dataset.taskId;
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `task:${draggedTaskId}`);
    });
    NT.dom.taskList.addEventListener('dragend', () => {
      draggedTaskId = null;
      NT.dom.taskList.querySelectorAll('.dragging, .drag-over').forEach(n => n.classList.remove('dragging', 'drag-over'));
    });
    NT.dom.taskList.addEventListener('dragover', e => {
      const card = e.target.closest('.task-card[data-task-id]');
      if (!card || !draggedTaskId || card.dataset.taskId === draggedTaskId) return;
      e.preventDefault();
      NT.dom.taskList.querySelectorAll('.drag-over').forEach(n => { if (n !== card) n.classList.remove('drag-over'); });
      card.classList.add('drag-over');
    });
    NT.dom.taskList.addEventListener('drop', e => {
      const targetCard = e.target.closest('.task-card[data-task-id]');
      if (!targetCard || !draggedTaskId) return;
      e.preventDefault();
      const targetId = targetCard.dataset.taskId;
      if (targetId === draggedTaskId) return;
      const fromIdx = NT.state.tasks.findIndex(t => t.id === draggedTaskId);
      const toIdx = NT.state.tasks.findIndex(t => t.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return;
      NT.store.pushUndo('Reordenar tarefas');
      const [moved] = NT.state.tasks.splice(fromIdx, 1);
      const insertIdx = NT.state.tasks.findIndex(t => t.id === targetId);
      NT.state.tasks.splice(insertIdx, 0, moved);
      NT.state.sortBy = 'manual';
      NT.store.reindexTaskOrders(moved.pageId);
      NT.store.saveNow();
      NT.render.renderAll();
    });

    // Dedicated Task Page events
    NT.dom.taskPageView.addEventListener('click', e => {
      const task = NT.store.getTask(NT.ui.openTaskId);
      if (!task) return;

      const actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === 'go-back') {
        closeTaskPage();
      } else if (action === 'export-task-md') {
        exportTaskMarkdown(task);
      } else if (action === 'page-toggle-done') {
        toggleTaskDone(task);
      } else if (action === 'ask-page-delete') {
        openConfirmModal(
          'Excluir tarefa?',
          `Tem certeza que deseja excluir "${task.title}" e todas as suas subtarefas?`,
          () => deleteTaskById(task.id)
        );
      } else if (action === 'open-add-sub-modal') {
        openAddSubModal();
      } else if (action === 'toggle-sub') {
        const subId = e.target.closest('[data-sub-id]')?.dataset.subId;
        const sub = task.subtasks.find(s => s.id === subId);
        if (sub) toggleSubtaskDone(task, sub);
      } else if (action === 'open-sub-drawer') {
        const subId = e.target.closest('[data-sub-id]')?.dataset.subId;
        if (subId) openSubDrawer(subId);
      } else if (action === 'open-task-tag-color') {
        const tag = actionEl.dataset.tag;
        if (!tag) return;
        NT.ui.tagColorPicker = NT.ui.tagColorPicker?.scope === 'task' && NT.ui.tagColorPicker.tag === tag
          ? null
          : { scope: 'task', tag };
        NT.render.renderAll();
      } else if (action === 'remove-task-tag') {
        e.stopPropagation();
        const tag = actionEl.dataset.tag;
        if (tag) {
          task.tags = (task.tags || []).filter(t => t !== tag);
          if (NT.ui.tagColorPicker?.tag === tag) NT.ui.tagColorPicker = null;
          NT.store.saveNow();
          NT.render.renderAll();
        }
      } else if (action === 'ask-del-sub') {
        const subId = e.target.closest('[data-sub-id]')?.dataset.subId;
        const sub = task.subtasks.find(s => s.id === subId);
        if (!sub) return;
        openConfirmModal(
          'Excluir subtarefa?',
          `Tem certeza que deseja excluir "${sub.title}"?`,
          () => {
            NT.store.pushUndo('Excluir subtarefa');
            task.subtasks = task.subtasks.filter(s => s.id !== subId);
            if (NT.ui.editingSubId === subId) NT.ui.editingSubId = null;
            NT.store.syncTaskCompletionFromSubtasks(task);
            NT.store.saveNow();
            NT.render.renderAll();
            NT.uiHelpers.showToast('Subtarefa excluída', () => NT.store.undoLastAction());
          }
        );
      }
    });

    // Subtask drag-and-drop reordering inside task page
    let draggedSubId = null;
    NT.dom.taskPageView.addEventListener('dragstart', e => {
      const row = e.target.closest('.subtask-row[data-sub-id]');
      if (!row) return;
      draggedSubId = row.dataset.subId;
      row.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `sub:${draggedSubId}`);
    });
    NT.dom.taskPageView.addEventListener('dragend', () => {
      draggedSubId = null;
      NT.dom.taskPageView.querySelectorAll('.subtask-row.dragging, .subtask-row.drag-over').forEach(n => n.classList.remove('dragging', 'drag-over'));
    });
    NT.dom.taskPageView.addEventListener('dragover', e => {
      const row = e.target.closest('.subtask-row[data-sub-id]');
      if (!row || !draggedSubId || row.dataset.subId === draggedSubId) return;
      e.preventDefault();
      NT.dom.taskPageView.querySelectorAll('.subtask-row.drag-over').forEach(n => { if (n !== row) n.classList.remove('drag-over'); });
      row.classList.add('drag-over');
    });
    NT.dom.taskPageView.addEventListener('drop', e => {
      const targetRow = e.target.closest('.subtask-row[data-sub-id]');
      if (!targetRow || !draggedSubId) return;
      e.preventDefault();
      const task = NT.store.getTask(NT.ui.openTaskId);
      if (!task) return;
      const fromIdx = task.subtasks.findIndex(s => s.id === draggedSubId);
      const toIdx = task.subtasks.findIndex(s => s.id === targetRow.dataset.subId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
      NT.store.pushUndo('Reordenar subtarefas');
      const [moved] = task.subtasks.splice(fromIdx, 1);
      task.subtasks.splice(toIdx, 0, moved);
      NT.store.saveNow();
      NT.render.renderAll();
    });

    NT.dom.taskPageView.addEventListener('input', e => {
      const task = NT.store.getTask(NT.ui.openTaskId);
      if (!task) return;
      if (e.target.dataset.pageEdit === 'title') {
        const val = e.target.value.trim();
        if (val) {
          task.title = val;
          const crumb = document.getElementById('pageBreadcrumbTitle');
          if (crumb) crumb.textContent = val;
          NT.store.save();
        }
      }
    });

    NT.dom.taskPageView.addEventListener('change', e => {
      const task = NT.store.getTask(NT.ui.openTaskId);
      if (!task) return;

      if (e.target.id === 'subtaskFilterSelect') {
        NT.state.subtaskFilter = e.target.value;
        NT.store.saveNow();
        NT.render.renderAll();
        return;
      }

      const field = e.target.dataset.pageEdit;
      if (field) {
        if (field === 'title') {
          if (e.target.value.trim()) task.title = e.target.value.trim();
        } else if (field === 'pageId') {
          if (NT.state.pages.some(p => p.id === e.target.value) && task.pageId !== e.target.value) {
            NT.store.pushUndo('Mover tarefa de página');
            task.pageId = e.target.value;
            NT.state.activePageId = e.target.value;
            NT.uiHelpers.showToast(`Movida para "${NT.store.getPageById(e.target.value).name}"`);
          }
        } else {
          task[field] = e.target.value;
          if (field === 'recurrence') {
            D.applyRecurrenceDueDate(task, e.target.value);
          }
        }
        NT.store.saveNow();
        NT.render.renderAll();
      }
    });

    NT.dom.taskPageView.addEventListener('keydown', e => {
      const task = NT.store.getTask(NT.ui.openTaskId);
      if (!task) return;
      if (e.target.id === 'pageNewTaskTag' && (e.key === 'Enter' || e.key === ',')) {
        e.preventDefault();
        const parsed = S.parseTagList(e.target.value);
        if (parsed.length) {
          if (!Array.isArray(task.tags)) task.tags = [];
          S.addUniqueTags(task.tags, parsed);
          parsed.forEach(NT.store.ensureTagColor);
          NT.store.saveNow();
          NT.render.renderAll();
          document.getElementById('pageNewTaskTag')?.focus();
        }
      }
    });

    // Subtask Drawer events
    NT.dom.subDrawerBackdrop.addEventListener('click', closeSubDrawer);

    let committingDrawerTag = false;
    function addDrawerTag(keepOpen = false) {
      if (committingDrawerTag) return;
      committingDrawerTag = true;
      try {
        const task = NT.store.getTask(NT.ui.openTaskId);
        const sub = task?.subtasks.find(s => s.id === NT.ui.editingSubId);
        const input = document.getElementById('drawerNewTagInput');
        if (!sub || !input) return;
        const parsed = S.parseTagList(input.value);
        NT.ui.addingDrawerTag = keepOpen;
        if (parsed.length) {
          if (!Array.isArray(sub.tags)) sub.tags = [];
          S.addUniqueTags(sub.tags, parsed);
          parsed.forEach(NT.store.ensureTagColor);
          NT.store.saveNow();
        }
        NT.render.renderAll();
        if (keepOpen) document.getElementById('drawerNewTagInput')?.focus();
      } finally {
        committingDrawerTag = false;
      }
    }

    NT.dom.subDrawer.addEventListener('click', e => {
      const task = NT.store.getTask(NT.ui.openTaskId);
      const sub = task?.subtasks.find(s => s.id === NT.ui.editingSubId);
      if (!task || !sub) return;

      const actBtn = e.target.closest('[data-drawer-action]');
      if (!actBtn) return;
      const act = actBtn.dataset.drawerAction;

      if (act === 'close') {
        closeSubDrawer();
      } else if (act === 'open-tag-input') {
        NT.ui.addingDrawerTag = true;
        NT.render.renderSubDrawer();
        document.getElementById('drawerNewTagInput')?.focus();
      } else if (act === 'add-tag') {
        addDrawerTag();
      } else if (act === 'open-tag-color') {
        const tag = actBtn.dataset.tag;
        if (!tag) return;
        NT.ui.tagColorPicker = NT.ui.tagColorPicker?.scope === 'drawer' && NT.ui.tagColorPicker.tag === tag
          ? null
          : { scope: 'drawer', tag };
        NT.render.renderSubDrawer();
      } else if (act === 'remove-tag') {
        e.stopPropagation();
        const tag = actBtn.dataset.tag;
        sub.tags = (sub.tags || []).filter(t => t !== tag);
        if (NT.ui.tagColorPicker?.tag === tag) NT.ui.tagColorPicker = null;
        NT.store.saveNow();
        NT.render.renderAll();
      } else if (act === 'ask-delete') {
        openConfirmModal(
          'Excluir subtarefa?',
          `Tem certeza que deseja excluir "${sub.title}"?`,
          () => {
            NT.store.pushUndo('Excluir subtarefa');
            task.subtasks = task.subtasks.filter(s => s.id !== sub.id);
            NT.ui.editingSubId = null;
            NT.store.syncTaskCompletionFromSubtasks(task);
            NT.store.saveNow();
            NT.render.renderAll();
            NT.uiHelpers.showToast('Subtarefa excluída', () => NT.store.undoLastAction());
          }
        );
      }
    });

    // Granular title update — does NOT re-render the entire task page per keystroke!
    NT.dom.subDrawer.addEventListener('input', e => {
      const task = NT.store.getTask(NT.ui.openTaskId);
      const sub = task?.subtasks.find(s => s.id === NT.ui.editingSubId);
      if (!task || !sub) return;
      if (e.target.dataset.drawerEdit === 'title') {
        const val = e.target.value.trim();
        if (val) {
          sub.title = val;
          NT.store.save();
          const rowText = NT.dom.taskPageView.querySelector(`.subtask-row[data-sub-id="${CSS.escape(sub.id)}"] .sub-text`);
          if (rowText) rowText.textContent = val;
        }
      }
    });

    NT.dom.subDrawer.addEventListener('change', e => {
      const task = NT.store.getTask(NT.ui.openTaskId);
      const sub = task?.subtasks.find(s => s.id === NT.ui.editingSubId);
      if (!task || !sub) return;
      const field = e.target.dataset.drawerEdit;
      if (field === 'dueDate' || field === 'recurrence') {
        sub[field] = e.target.value;
        if (field === 'recurrence') {
          D.applyRecurrenceDueDate(sub, e.target.value);
        }
        NT.store.syncTaskCompletionFromSubtasks(task);
        NT.store.saveNow();
        NT.render.renderAll();
      }
    });

    NT.dom.subDrawer.addEventListener('keydown', e => {
      if (e.target.id === 'drawerNewTagInput') {
        if (e.key === 'Enter' || e.key === ',') {
          e.preventDefault();
          addDrawerTag(e.key === ',');
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          NT.ui.addingDrawerTag = false;
          NT.render.renderSubDrawer();
        }
      }
    });

    NT.dom.subDrawer.addEventListener('focusout', e => {
      if (e.target.id === 'drawerNewTagInput' && NT.ui.addingDrawerTag && !committingDrawerTag) {
        addDrawerTag(false);
      }
    });

    NT.dom.taskPageView.addEventListener('paste', S.handleRichPaste);
    NT.dom.subDrawer.addEventListener('paste', S.handleRichPaste);

    // Add Subtask Modal Events
    let addSubBackdropCalWasOpen = false;
    NT.dom.addSubModalOverlay.addEventListener('mousedown', e => {
      addSubBackdropCalWasOpen = e.target === NT.dom.addSubModalOverlay && Boolean(NT.ui.calendar);
    });
    NT.dom.addSubModalOverlay.addEventListener('click', e => {
      if (e.target === NT.dom.addSubModalOverlay) {
        if (addSubBackdropCalWasOpen) {
          addSubBackdropCalWasOpen = false;
          return;
        }
        closeAddSubModal();
      }
    });
    NT.dom.btnAddSubClose.addEventListener('click', closeAddSubModal);
    NT.dom.btnAddSubCancel.addEventListener('click', closeAddSubModal);
    NT.dom.addSubModalForm.addEventListener('submit', e => {
      e.preventDefault();
      submitPageNewSubtask();
    });
    NT.dom.pageNewSubRecurrence.addEventListener('change', () => {
      if (NT.dom.pageNewSubRecurrence.value !== 'custom_days' && NT.ui.newSubRepeatDays.length > 0) {
        NT.ui.newSubRepeatDays = [];
        NT.dom.pageNewSubDueBtn.classList.toggle('has-value', Boolean(NT.ui.newSubDue || NT.ui.newSubDates.length));
        const span = NT.dom.pageNewSubDueBtn.querySelector('span');
        if (span) span.textContent = D.formatDateTriggerText(NT.ui.newSubDue, NT.ui.newSubDates, NT.ui.newSubRepeatDays, 'Escolher dias');
      }
    });

    // Confirm Modal Events
    NT.dom.btnConfirmCancel.addEventListener('click', closeConfirmModal);
    NT.dom.confirmModalOverlay.addEventListener('click', e => {
      if (e.target === NT.dom.confirmModalOverlay) closeConfirmModal();
    });
    NT.dom.btnConfirmOk.addEventListener('click', () => {
      const fn = NT.ui.pendingConfirm;
      closeConfirmModal();
      if (fn) fn();
    });

    // Global Keyboard Shortcuts + Focus Trap
    document.addEventListener('keydown', e => {
      // Focus traps for open dialogs
      if (!NT.dom.confirmModalOverlay.hidden) {
        trapFocusInModal(e, NT.dom.confirmModalOverlay);
      } else if (!NT.dom.addSubModalOverlay.hidden) {
        trapFocusInModal(e, NT.dom.addSubModalOverlay);
      } else if (!NT.dom.cmdOverlay.hidden) {
        trapFocusInModal(e, NT.dom.cmdOverlay);
      }

      // Ctrl+K / Cmd+K: Command Palette
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (NT.ui.commandPaletteOpen) NT.commandPalette.close();
        else NT.commandPalette.open();
        return;
      }

      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      const inEditable = activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select' || Boolean(document.activeElement?.isContentEditable);

      // Ctrl+Z: Global Undo for structural actions when not editing text
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z' && !inEditable) {
        e.preventDefault();
        NT.store.undoLastAction();
        return;
      }

      // N: Quick focus new task input in list view
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'n' && !inEditable && !NT.ui.openTaskId && NT.dom.cmdOverlay.hidden && NT.dom.confirmModalOverlay.hidden && NT.dom.addSubModalOverlay.hidden) {
        e.preventDefault();
        NT.dom.newTaskTitle.focus();
        return;
      }

      if (e.key === 'Escape') {
        if (NT.ui.calendar) {
          NT.calendar.closeCalendar();
          return;
        }
        if (!NT.dom.formatToolbar.hidden) {
          NT.toolbar.hideFormatToolbar();
          return;
        }
        if (NT.ui.commandPaletteOpen) {
          NT.commandPalette.close();
          return;
        }
        if (!NT.dom.confirmModalOverlay.hidden) {
          closeConfirmModal();
          return;
        }
        if (!NT.dom.addSubModalOverlay.hidden) {
          closeAddSubModal();
          return;
        }
        if (NT.ui.openTaskId) {
          if (NT.ui.tagColorPicker) {
            NT.ui.tagColorPicker = null;
            NT.render.renderAll();
            return;
          }
          if (NT.ui.blockMenu) {
            NT.blocks.closeBlockMenu();
            return;
          }
          if (NT.ui.editingSubId) {
            closeSubDrawer();
            return;
          }
          if (inEditable) {
            document.activeElement.blur();
          } else {
            closeTaskPage();
          }
        }
      }
    });
  }

  NT.actions = {
    toggleTheme,
    openPage,
    openGlobalView,
    openNewPageForm,
    toggleTaskDone,
    deleteTaskById,
    openTaskPage,
    closeTaskPage,
    openSubDrawer,
    closeSubDrawer,
    openAddSubModal,
    closeAddSubModal,
    openConfirmModal,
    closeConfirmModal,
    exportBackup,
    triggerImportBackup,
    exportTaskMarkdown,
    exportActivePageMarkdown
  };

  NT.events = {
    bindAllEvents
  };
})(typeof window !== 'undefined' ? window : globalThis);
