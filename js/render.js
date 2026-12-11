((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const C = NT.constants;
  const D = NT.dates;
  const S = NT.sanitize;
  const I = NT.icons;

  function showToast(text, undoFn = null) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>${S.escapeHtml(text)}</span>`;
    if (undoFn) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Desfazer';
      btn.addEventListener('click', () => {
        undoFn();
        toast.remove();
      });
      toast.appendChild(btn);
    }
    NT.dom.toastWrap.appendChild(toast);
    setTimeout(() => toast.remove(), 4200);
  }

  function recurrenceOptionsHtml(selected) {
    const opt = key => `<option value="${key}" ${selected === key ? 'selected' : ''}>${S.escapeHtml(C.RECURRENCES[key])}</option>`;
    return [
      opt('none'),
      opt('daily'),
      opt('weekdays'),
      opt('weekly'),
      selected === 'custom_days' ? opt('custom_days') : '',
      `<optgroup label="Dia da semana">${['weekly_mon', 'weekly_tue', 'weekly_wed', 'weekly_thu', 'weekly_fri', 'weekly_sat', 'weekly_sun'].map(opt).join('')}</optgroup>`,
      opt('monthly'),
      opt('yearly')
    ].join('');
  }

  function priorityOptionsHtml(selected = 'none') {
    return Object.entries(C.PRIORITIES)
      .map(([key, info]) => `<option value="${key}" ${selected === key ? 'selected' : ''}>${S.escapeHtml(info.label)}</option>`)
      .join('');
  }

  function renderTagColorPopover(tag, scope) {
    const current = NT.store.getTagColorKey(tag);
    return `<div class="tag-color-popover" data-tag-popover>
      ${C.TAG_COLORS.map(c => `
        <button
          type="button"
          class="tag-swatch-btn ${current === c.key ? 'selected' : ''}"
          style="background:${c.swatch}"
          data-pick-tag-color="${c.key}"
          data-tag="${S.escapeHtml(tag)}"
          data-scope="${scope}"
          title="${c.label}"
          aria-label="Cor ${c.label}"
        ></button>
      `).join('')}
    </div>`;
  }

  function renderTheme() {
    document.documentElement.setAttribute('data-theme', NT.state.theme);
    NT.dom.themeLabel.textContent = NT.state.theme === 'dark' ? 'Modo claro' : 'Modo escuro';
  }

  function renderSidebarVisibility() {
    NT.dom.layout.classList.toggle('sidebar-collapsed', Boolean(NT.state.sidebarHidden));
  }

  function renderSidebar() {
    const activePage = NT.store.getActivePage();
    const todayCount = NT.store.getGlobalTodayCount();
    const upcomingCount = NT.store.getGlobalUpcomingCount();

    if (NT.dom.globalTodayCount) {
      NT.dom.globalTodayCount.textContent = todayCount;
      NT.dom.globalTodayCount.classList.toggle('has-alert', todayCount > 0);
    }
    if (NT.dom.globalUpcomingCount) {
      NT.dom.globalUpcomingCount.textContent = upcomingCount;
    }
    document.querySelectorAll('[data-open-global]').forEach(btn => {
      const isAct = !NT.ui.openTaskId && NT.ui.globalView === btn.dataset.openGlobal;
      btn.classList.toggle('active', isAct);
    });

    NT.dom.navPages.innerHTML = NT.state.pages.map(page => {
      const pendingCount = NT.state.tasks.filter(t => t.pageId === page.id && !t.done).length;
      const isActive = !NT.ui.globalView && activePage.id === page.id;

      if (NT.ui.renamingPageId === page.id) {
        return `<li class="page-nav-item" data-page-id="${S.escapeHtml(page.id)}">
          <input type="text" class="page-rename-input" data-rename-page-input value="${S.escapeHtml(page.name)}" maxlength="36" aria-label="Renomear página">
        </li>`;
      }

      return `<li class="page-nav-item" data-page-id="${S.escapeHtml(page.id)}" draggable="true">
        <button type="button" class="nav-btn ${isActive ? 'active' : ''}" data-open-page="${S.escapeHtml(page.id)}">
          <span class="page-nav-left">
            <span class="page-nav-icon">${I.getPageDocIcon()}</span>
            <span class="page-nav-name">${S.escapeHtml(page.name)}</span>
          </span>
          <span class="count">${pendingCount}</span>
        </button>
        <div class="page-nav-actions">
          <button type="button" class="page-nav-act-btn" data-rename-page="${S.escapeHtml(page.id)}" title="Renomear página" aria-label="Renomear página">${I.getEditIcon(12)}</button>
          <button type="button" class="page-nav-act-btn danger" data-delete-page="${S.escapeHtml(page.id)}" title="Excluir página" aria-label="Excluir página">${I.getTrashIcon(12)}</button>
        </div>
      </li>`;
    }).join('');
  }

  function renderHeader() {
    const isGlobal = Boolean(NT.ui.globalView);
    const activePage = NT.store.getActivePage();

    NT.dom.viewTitleInput.hidden = isGlobal;
    NT.dom.viewTitleStatic.hidden = !isGlobal;
    NT.dom.pageViewTabs.hidden = isGlobal;

    if (isGlobal) {
      NT.dom.viewTitleStatic.textContent = NT.ui.globalView === 'today' ? 'Hoje' : 'Próximos 7 dias';
    } else if (document.activeElement !== NT.dom.viewTitleInput) {
      NT.dom.viewTitleInput.value = activePage.name;
    }

    NT.dom.newTaskDueLabel.textContent = NT.ui.newTaskDue ? D.formatDateLabel(NT.ui.newTaskDue) : 'Prazo';
    NT.dom.newTaskDueBtn.classList.toggle('has-value', Boolean(NT.ui.newTaskDue));
    if (NT.dom.newTaskPriority) {
      NT.dom.newTaskPriority.value = NT.ui.newTaskPriority || 'none';
    }

    if (!isGlobal) {
      const pageTasks = NT.store.getPageTasks(activePage.id);
      const tabAll = document.getElementById('tab-count-all');
      const tabToday = document.getElementById('tab-count-today');
      const tabCompleted = document.getElementById('tab-count-completed');
      if (tabAll) tabAll.textContent = pageTasks.filter(t => !t.done).length;
      if (tabToday) tabToday.textContent = pageTasks.filter(t => !t.done && D.isTodayTask(t)).length;
      if (tabCompleted) tabCompleted.textContent = pageTasks.filter(t => t.done).length;

      NT.dom.pageViewTabs.querySelectorAll('.view-tab').forEach(btn => {
        const active = NT.ui.view === btn.dataset.view;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }

    if (NT.dom.sortSelect) {
      NT.dom.sortSelect.value = NT.state.sortBy || 'manual';
    }

    if (NT.dom.btnSearchScope) {
      NT.dom.btnSearchScope.classList.toggle('active', NT.ui.searchGlobal);
      NT.dom.btnSearchScope.textContent = NT.ui.searchGlobal ? 'Global' : 'Página';
      NT.dom.btnSearchScope.title = NT.ui.searchGlobal
        ? 'Buscando em todas as páginas (clique para buscar só nesta página)'
        : 'Buscando nesta página (clique para buscar em todas as páginas)';
    }

    if (NT.dom.activeFiltersBar) {
      if (NT.ui.tagFilter) {
        NT.dom.activeFiltersBar.hidden = false;
        NT.dom.activeFiltersBar.innerHTML = `
          <span>Filtrando por tag:</span>
          <span class="tag-pill" style="${NT.store.getTagStyleAttr(NT.ui.tagFilter)}">${S.escapeHtml(NT.ui.tagFilter)}</span>
          <button type="button" class="filter-clear-btn" id="btnClearTagFilter">Limpar filtro &times;</button>
        `;
      } else {
        NT.dom.activeFiltersBar.hidden = true;
        NT.dom.activeFiltersBar.innerHTML = '';
      }
    }
  }

  function renderTaskCard(task) {
    const activeFilter = NT.state.subtaskFilter || 'today';
    const cardSubs = NT.store.filterSubtasks(task.subtasks, activeFilter);
    const totalSub = cardSubs.length;
    const doneSub = cardSubs.filter(s => s.done).length;
    const overdue = Boolean(task.dueDate && task.dueDate < D.todayISO() && !task.done);
    const showPageBadge = Boolean(NT.ui.globalView || (NT.ui.search.trim() && NT.ui.searchGlobal));
    const draggable = !NT.ui.globalView && !NT.ui.search.trim() && !NT.ui.tagFilter && NT.ui.view !== 'completed';

    const metaParts = [];
    if (showPageBadge) {
      const page = NT.store.getPageById(task.pageId);
      metaParts.push(`<span class="meta-page-badge">${S.escapeHtml(page.name)}</span>`);
    }
    if (task.priority && task.priority !== 'none' && C.PRIORITIES[task.priority]) {
      metaParts.push(`<span class="priority-badge priority-${S.escapeHtml(task.priority)}">${S.escapeHtml(C.PRIORITIES[task.priority].label)}</span>`);
    }
    if (task.dueDate) {
      metaParts.push(`<span class="meta-tag ${overdue ? 'overdue' : ''}">${S.escapeHtml(D.formatDateLabel(task.dueDate))}</span>`);
    }
    if (task.recurrence && task.recurrence !== 'none') {
      metaParts.push(`<span class="meta-tag recurrence" title="Recorrência: ${S.escapeHtml(C.RECURRENCES[task.recurrence])}">
        <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M12.5 5.5A5 5 0 0 0 4.2 4.2M3.5 10.5A5 5 0 0 0 11.8 11.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M12.8 3V5.8H10M3.2 13V10.2H6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        ${S.escapeHtml(C.RECURRENCES[task.recurrence])}
      </span>`);
    }
    if (totalSub > 0) {
      metaParts.push(`<span class="meta-tag">${doneSub}/${totalSub} subtarefas</span>`);
    }
    (task.tags || []).forEach(tag => {
      metaParts.push(`<button type="button" class="tag-pill filterable" style="${NT.store.getTagStyleAttr(tag)}" data-action="filter-tag" data-tag="${S.escapeHtml(tag)}" title="Filtrar pela tag ${S.escapeHtml(tag)}">${S.escapeHtml(tag)}</button>`);
    });

    return `<article class="task-card ${task.done ? 'done' : ''}" data-task-id="${S.escapeHtml(task.id)}" ${draggable ? 'draggable="true"' : ''}>
      <div class="task-summary" data-action="open-page">
        ${draggable ? `<span class="drag-grip" title="Arrastar para reordenar" aria-hidden="true">${I.getDragGripIcon()}</span>` : ''}
        <button type="button" class="check-btn" data-action="toggle-done" aria-label="Concluir tarefa">
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 6.2L4.9 8.6L9.6 3.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>

        <div class="task-main-info">
          <div class="task-title">${S.escapeHtml(task.title)}</div>
          ${metaParts.length > 0 ? `<div class="task-meta">${metaParts.join('')}</div>` : ''}
        </div>

        <span class="open-arrow" aria-hidden="true">
          Abrir
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>
      </div>
    </article>`;
  }

  function renderSubtaskRow(sub) {
    const overdue = Boolean(sub.dueDate && sub.dueDate < D.todayISO() && !sub.done);
    const tagsHtml = (sub.tags || []).map(tag => `
      <span class="tag-pill" style="${NT.store.getTagStyleAttr(tag)}">${S.escapeHtml(tag)}</span>
    `).join('');

    const extraDatesCount = (sub.scheduledDates || []).length;
    const dateLabel = sub.dueDate
      ? `${D.formatDateLabel(sub.dueDate)}${extraDatesCount > 0 ? ` (+${extraDatesCount})` : ''}`
      : '';
    const dateHtml = dateLabel
      ? `<span class="sub-meta-chip ${overdue ? 'overdue' : ''}" title="${extraDatesCount > 0 ? `Datas: ${[sub.dueDate, ...sub.scheduledDates].map(d => D.formatDateLabel(d)).join(', ')}` : ''}">${S.escapeHtml(dateLabel)}</span>`
      : '';

    const recLabel = D.getRecurrenceLabel(sub);
    const recHtml = recLabel
      ? `<span class="sub-meta-chip" title="Recorrência: ${S.escapeHtml(recLabel)}">
          <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M12.5 5.5A5 5 0 0 0 4.2 4.2M3.5 10.5A5 5 0 0 0 11.8 11.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <path d="M12.8 3V5.8H10M3.2 13V10.2H6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          ${S.escapeHtml(recLabel)}
        </span>`
      : '';

    const todoBlocks = (sub.blocks || []).filter(b => b.type === 'todo');
    const checklistTotal = todoBlocks.length;
    const checklistDone = todoBlocks.filter(b => b.done).length;
    const checklistHtml = checklistTotal > 0
      ? `<span class="sub-meta-chip" data-sub-steps-chip>${checklistDone}/${checklistTotal} passos</span>`
      : '';

    const hasContent = (sub.blocks || []).some(b =>
      b.type === 'divider' || (b.html && b.html.replace(/<[^>]*>/g, '').trim()) || (b.html && b.html.includes('<table'))
    );
    const notesIcon = hasContent
      ? `<span class="sub-has-notes" title="Possui conteúdo">
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
            <path d="M3 4H13M3 8H13M3 12H9" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
          </svg>
        </span>`
      : '';

    return `<li class="subtask-row ${sub.done ? 'done' : ''}" data-sub-id="${S.escapeHtml(sub.id)}" draggable="true">
      <span class="drag-grip" title="Arrastar para reordenar" aria-hidden="true">${I.getDragGripIcon()}</span>
      <button type="button" class="sub-check" data-action="toggle-sub" aria-label="Concluir subtarefa">
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
          <path d="M2.5 6.2L4.9 8.6L9.6 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>

      <span class="sub-text" data-action="open-sub-drawer" title="Abrir detalhes da subtarefa">${S.escapeHtml(sub.title)}</span>

      <div class="sub-controls">
        ${notesIcon}
        ${checklistHtml}
        ${tagsHtml ? `<div class="sub-tags-wrap">${tagsHtml}</div>` : ''}
        ${dateHtml}
        ${recHtml}

        <div class="sub-row-actions">
          <button type="button" class="sub-edit-btn" data-action="open-sub-drawer" title="Edição rápida" aria-label="Edição rápida">${I.getEditIcon(14)}</button>
          <button type="button" class="sub-del" data-action="ask-del-sub" title="Excluir subtarefa" aria-label="Excluir subtarefa">${I.getTrashIcon(14)}</button>
        </div>
      </div>
    </li>`;
  }

  function renderSubDrawer() {
    const task = NT.ui.openTaskId ? NT.store.getTask(NT.ui.openTaskId) : null;
    const sub = task && NT.ui.editingSubId ? task.subtasks.find(s => s.id === NT.ui.editingSubId) : null;

    if (!sub) {
      NT.dom.subDrawer.hidden = true;
      NT.dom.subDrawerBackdrop.hidden = true;
      return;
    }

    if (!Array.isArray(sub.blocks) || sub.blocks.length === 0) {
      sub.blocks = [NT.store.normalizeBlock({ id: NT.store.uid('blk'), type: 'text' })];
    }

    NT.dom.subDrawer.hidden = false;
    NT.dom.subDrawerBackdrop.hidden = false;

    const tagsHtml = (sub.tags || []).map(tag => {
      const isPicking = NT.ui.tagColorPicker?.scope === 'drawer' && NT.ui.tagColorPicker.tag === tag;
      return `<span class="tag-pill-wrap">
        <span class="tag-pill clickable" style="${NT.store.getTagStyleAttr(tag)}" data-drawer-action="open-tag-color" data-tag="${S.escapeHtml(tag)}" title="Clique para mudar a cor">
          ${S.escapeHtml(tag)}
          <button type="button" class="tag-remove-btn" data-drawer-action="remove-tag" data-tag="${S.escapeHtml(tag)}" aria-label="Remover tag ${S.escapeHtml(tag)}">&times;</button>
        </span>
        ${isPicking ? renderTagColorPopover(tag, 'drawer') : ''}
      </span>`;
    }).join('');

    NT.dom.subDrawer.innerHTML = `
      <div class="drawer-header">
        <span class="drawer-title">Detalhes da subtarefa</span>
        <button type="button" class="drawer-close-btn" data-drawer-action="close" aria-label="Fechar painel">&times;</button>
      </div>

      <div class="drawer-body">
        <div class="drawer-field">
          <label class="drawer-label" for="drawerSubTitle">Título</label>
          <input type="text" id="drawerSubTitle" class="drawer-input" data-drawer-edit="title" value="${S.escapeHtml(sub.title)}" placeholder="Nome da subtarefa">
        </div>

        <div class="drawer-field">
          <label class="drawer-label">Prazo e dias</label>
          <button
            type="button"
            class="date-picker-trigger full-width ${(sub.dueDate || (sub.scheduledDates || []).length || (sub.repeatDays || []).length) ? 'has-value' : ''}"
            data-open-cal="drawer-sub"
          >
            ${I.getCalendarIcon()}
            <span>${S.escapeHtml(D.formatDateTriggerText(sub.dueDate, sub.scheduledDates, sub.recurrence === 'custom_days' ? sub.repeatDays : [], 'Selecionar data ou dias...'))}</span>
          </button>
        </div>

        <div class="drawer-field">
          <label class="drawer-label" for="drawerSubRecurrence">Recorrência</label>
          <select id="drawerSubRecurrence" class="drawer-select" data-drawer-edit="recurrence">
            ${recurrenceOptionsHtml(sub.recurrence || 'none')}
          </select>
        </div>

        <div class="drawer-field">
          <span class="drawer-label">Tags</span>
          <div class="notion-tags-row">
            ${tagsHtml}
            ${NT.ui.addingDrawerTag
              ? `<input type="text" id="drawerNewTagInput" class="tag-inline-input" placeholder="Nova tag..." maxlength="24" aria-label="Nova tag">`
              : `<button type="button" class="tag-add-trigger tag-add-plus-btn" data-drawer-action="open-tag-input" title="Adicionar tag" aria-label="Adicionar tag">+</button>`}
          </div>
        </div>

        <div class="drawer-divider"></div>

        <div class="notion-editor" id="drawerBlockEditor" data-editor-scope="drawer">
          ${sub.blocks.map((b, i) => NT.blocks.renderNotionBlock(b, 'drawer', i, sub.blocks)).join('')}
          <div class="notion-editor-tail" data-editor-append="drawer" title="Clique para adicionar um bloco">
            <span class="notion-editor-tail-hint">+ Clique para adicionar um bloco...</span>
          </div>
        </div>
      </div>

      <div class="drawer-footer">
        <button type="button" class="btn-delete" data-drawer-action="ask-delete">
          ${I.getTrashIcon(14)}
          <span>Excluir</span>
        </button>
        <button type="button" class="btn-add" data-drawer-action="close">Concluído</button>
      </div>
    `;
  }

  function renderTaskPage(task) {
    if (!Array.isArray(task.blocks) || task.blocks.length === 0) {
      task.blocks = [NT.store.normalizeBlock({ id: NT.store.uid('blk'), type: 'text' })];
    }
    const activeFilter = NT.state.subtaskFilter || 'today';
    const filteredSubs = NT.store.filterSubtasks(task.subtasks, activeFilter);
    const totalSub = filteredSubs.length;
    const doneSub = filteredSubs.filter(s => s.done).length;
    const pct = totalSub > 0 ? Math.round((doneSub / totalSub) * 100) : 0;
    const hiddenCount = task.subtasks.length - filteredSubs.length;

    const sortedSubs = filteredSubs.slice().sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return 0;
    });

    const filterOptionsHtml = Object.entries(C.SUBTASK_FILTERS)
      .map(([key, label]) => `<option value="${key}" ${activeFilter === key ? 'selected' : ''}>${S.escapeHtml(label)}</option>`)
      .join('');

    const pageOptionsHtml = NT.state.pages
      .map(p => `<option value="${S.escapeHtml(p.id)}" ${p.id === task.pageId ? 'selected' : ''}>${S.escapeHtml(p.name)}</option>`)
      .join('');

    const taskTagsHtml = (task.tags || []).map(tag => {
      const isPicking = NT.ui.tagColorPicker?.scope === 'task' && NT.ui.tagColorPicker.tag === tag;
      return `<span class="tag-pill-wrap">
        <span class="tag-pill clickable" style="${NT.store.getTagStyleAttr(tag)}" data-action="open-task-tag-color" data-tag="${S.escapeHtml(tag)}" title="Clique para mudar a cor">
          ${S.escapeHtml(tag)}
          <button type="button" class="tag-remove-btn" data-action="remove-task-tag" data-tag="${S.escapeHtml(tag)}" title="Remover tag" aria-label="Remover tag ${S.escapeHtml(tag)}">&times;</button>
        </span>
        ${isPicking ? renderTagColorPopover(tag, 'task') : ''}
      </span>`;
    }).join('');

    NT.dom.taskPageView.innerHTML = `
      <div class="task-page-topbar">
        <div class="task-page-nav">
          <button type="button" class="menu-btn" data-toggle-sidebar title="Mostrar menu lateral" aria-label="Mostrar menu lateral">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="2.25" y="3" width="13.5" height="12" rx="2.25" stroke="currentColor" stroke-width="1.4"/>
              <path d="M6.75 3V15" stroke="currentColor" stroke-width="1.4"/>
            </svg>
          </button>
          <button type="button" class="back-btn" data-action="go-back">
            <span>${S.escapeHtml(NT.store.getPageById(task.pageId).name)}</span>
          </button>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current" id="pageBreadcrumbTitle">${S.escapeHtml(task.title)}</span>
        </div>

        <div class="task-page-actions">
          <button type="button" class="btn-secondary-pill" data-action="export-task-md" title="Exportar tarefa em Markdown">
            ${I.getDownloadIcon(13)}
            <span>.md</span>
          </button>
          <button type="button" class="btn-status-pill ${task.done ? 'is-done' : ''}" data-action="page-toggle-done">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.2 6.2L4.8 8.8L9.8 3.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>${task.done ? 'Concluída' : 'Concluir'}</span>
          </button>
          <button type="button" class="btn-delete" data-action="ask-page-delete" title="Excluir tarefa">
            ${I.getTrashIcon(14)}
            <span>Excluir</span>
          </button>
        </div>
      </div>

      <div class="task-page-grid">
        <div class="task-page-main">
          <input
            type="text"
            class="notion-title-input ${task.done ? 'is-done' : ''}"
            value="${S.escapeHtml(task.title)}"
            data-page-edit="title"
            placeholder="Sem título"
            aria-label="Título da tarefa"
          >

          <div class="notion-props">
            <div class="notion-prop-row">
              <span class="notion-prop-label">Página</span>
              <div class="notion-prop-value">
                <select class="clean-select" data-page-edit="pageId" aria-label="Mover tarefa para página">
                  ${pageOptionsHtml}
                </select>
              </div>
            </div>

            <div class="notion-prop-row">
              <span class="notion-prop-label">Prazo</span>
              <div class="notion-prop-value">
                <button
                  type="button"
                  class="date-picker-trigger ${task.dueDate ? 'has-value' : ''}"
                  data-open-cal="task-page"
                  aria-label="Prazo da tarefa"
                >
                  ${I.getCalendarIcon()}
                  <span>${S.escapeHtml(task.dueDate ? D.formatDateLabel(task.dueDate) : 'Sem prazo')}</span>
                </button>
              </div>
            </div>

            <div class="notion-prop-row">
              <span class="notion-prop-label">Prioridade</span>
              <div class="notion-prop-value">
                <select class="clean-select" data-page-edit="priority" aria-label="Prioridade da tarefa">
                  ${priorityOptionsHtml(task.priority || 'none')}
                </select>
              </div>
            </div>

            <div class="notion-prop-row">
              <span class="notion-prop-label">Recorrência</span>
              <div class="notion-prop-value">
                <select class="clean-select" data-page-edit="recurrence" aria-label="Recorrência da tarefa">
                  ${recurrenceOptionsHtml(task.recurrence || 'none')}
                </select>
              </div>
            </div>

            <div class="notion-prop-row">
              <span class="notion-prop-label">Tags</span>
              <div class="notion-prop-value notion-tags-row">
                ${taskTagsHtml}
                <input type="text" class="tag-inline-input" id="pageNewTaskTag" placeholder="+ Nova tag..." maxlength="24" aria-label="Adicionar tag à tarefa">
              </div>
            </div>
          </div>

          <section class="page-section">
            <div class="page-section-title">
              <div class="section-title-left">
                <span>Subtarefas</span>
                <span class="page-section-count">${doneSub}/${totalSub}</span>
              </div>
              <div class="section-title-actions">
                <select class="section-filter-select" id="subtaskFilterSelect" aria-label="Filtrar subtarefas">
                  ${filterOptionsHtml}
                </select>
                <button type="button" class="btn-section-add" data-action="open-add-sub-modal">
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M8 3.25V12.75M3.25 8H12.75" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
                  </svg>
                  <span>Adicionar</span>
                </button>
              </div>
            </div>

            ${totalSub > 0 ? `<div class="progress-strip"><div class="progress-strip-fill" style="width:${pct}%"></div></div>` : ''}

            ${sortedSubs.length > 0
              ? `<ul class="subtask-list" id="subtaskList">${sortedSubs.map(renderSubtaskRow).join('')}</ul>`
              : `<div class="subtask-empty-hint">
                  ${hiddenCount > 0
                    ? `Nenhuma subtarefa em "${S.escapeHtml(C.SUBTASK_FILTERS[activeFilter])}" (${hiddenCount} ${hiddenCount === 1 ? 'oculta em outras datas/status' : 'ocultas em outras datas/status'}).`
                    : 'Nenhuma subtarefa aqui ainda.'}
                </div>`}
          </section>
        </div>

        <section class="page-section notes-column">
          <div class="page-section-title">
            <span>Anotações</span>
            <span class="notes-shortcuts-hint">/ blocos · # título · [] tarefa</span>
          </div>

          <div class="notion-editor task-notes-blocks" id="taskBlockEditor" data-editor-scope="task">
            ${task.blocks.map((b, i) => NT.blocks.renderNotionBlock(b, 'task', i, task.blocks)).join('')}
            <div class="notion-editor-tail" data-editor-append="task" title="Clique para adicionar um bloco">
              <span class="notion-editor-tail-hint">+ Clique para adicionar um bloco...</span>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderTasks(tasks) {
    if (tasks.length === 0) {
      const msg = NT.ui.search.trim()
        ? `Nenhuma tarefa encontrada para "${S.escapeHtml(NT.ui.search.trim())}".`
        : NT.ui.tagFilter
          ? `Nenhuma tarefa com a tag "${S.escapeHtml(NT.ui.tagFilter)}".`
          : NT.ui.globalView === 'today'
            ? 'Tudo em dia! Nenhuma tarefa ou subtarefa vencendo hoje.'
            : NT.ui.globalView === 'upcoming'
              ? 'Nenhuma tarefa agendada para os próximos 7 dias.'
              : 'Nenhuma tarefa por aqui. Adicione uma acima para começar.';
      NT.dom.taskList.innerHTML = `<div class="empty-state">${msg}</div>`;
      return;
    }

    if (NT.ui.view === 'completed' && !NT.ui.globalView) {
      NT.dom.taskList.innerHTML = tasks.map(renderTaskCard).join('');
      return;
    }

    const active = tasks.filter(t => !t.done);
    const done = tasks.filter(t => t.done);
    NT.dom.taskList.innerHTML = active.map(renderTaskCard).join('') + done.map(renderTaskCard).join('');
  }

  function renderAll() {
    renderTheme();
    renderSidebarVisibility();
    renderSidebar();

    const activePageTask = NT.ui.openTaskId ? NT.store.getTask(NT.ui.openTaskId) : null;
    if (activePageTask) {
      NT.dom.listView.hidden = true;
      NT.dom.taskPageView.hidden = false;
      renderTaskPage(activePageTask);
      renderSubDrawer();

      if (NT.ui.pendingHighlightBlockId) {
        const targetId = NT.ui.pendingHighlightBlockId;
        NT.ui.pendingHighlightBlockId = null;
        requestAnimationFrame(() => NT.blocks.highlightBlockById(targetId));
      }
    } else {
      NT.ui.openTaskId = null;
      NT.ui.editingSubId = null;
      NT.dom.taskPageView.hidden = true;
      NT.dom.listView.hidden = false;
      renderSubDrawer();
      const tasks = NT.store.getVisibleTasks();
      renderHeader();
      renderTasks(tasks);
    }
  }

  NT.uiHelpers = { showToast };
  NT.render = {
    recurrenceOptionsHtml,
    priorityOptionsHtml,
    renderTagColorPopover,
    renderTheme,
    renderSidebarVisibility,
    renderSidebar,
    renderHeader,
    renderTaskCard,
    renderSubtaskRow,
    renderSubDrawer,
    renderTaskPage,
    renderTasks,
    renderAll
  };
})(typeof window !== 'undefined' ? window : globalThis);
