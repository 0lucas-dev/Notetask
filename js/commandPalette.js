((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const S = NT.sanitize;

  let activeIndex = 0;
  let flatItems = [];

  function collectItems(query) {
    const q = query.trim().toLowerCase();
    const groups = [];

    // 1. Quick Commands
    const commands = [
      { id: 'cmd:today', group: 'Ações rápidas', icon: '☀', title: 'Ir para Hoje', sub: 'Tarefas e subtarefas de hoje ou atrasadas', run: () => NT.actions.openGlobalView('today') },
      { id: 'cmd:upcoming', group: 'Ações rápidas', icon: '📅', title: 'Ir para Próximos 7 dias', sub: 'Compromissos da semana em todas as páginas', run: () => NT.actions.openGlobalView('upcoming') },
      { id: 'cmd:new-page', group: 'Ações rápidas', icon: '+', title: 'Criar nova página', sub: 'Adicionar página na barra lateral', run: () => NT.actions.openNewPageForm() },
      { id: 'cmd:theme', group: 'Ações rápidas', icon: '◐', title: NT.state.theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro', sub: 'Alternar tema visual', run: () => NT.actions.toggleTheme() },
      { id: 'cmd:export-json', group: 'Ações rápidas', icon: '↓', title: 'Exportar backup (JSON)', sub: 'Baixar cópia completa dos seus dados', run: () => NT.actions.exportBackup() },
      { id: 'cmd:import-json', group: 'Ações rápidas', icon: '↑', title: 'Importar backup (JSON)', sub: 'Restaurar dados a partir de um arquivo .json', run: () => NT.actions.triggerImportBackup() },
      { id: 'cmd:export-md', group: 'Ações rápidas', icon: 'M↓', title: 'Exportar página atual em Markdown', sub: 'Baixar .md com todas as tarefas e blocos', run: () => NT.actions.exportActivePageMarkdown() },
      { id: 'cmd:undo', group: 'Ações rápidas', icon: '↶', title: 'Desfazer última ação', sub: 'Ctrl+Z para ações estruturais', run: () => NT.store.undoLastAction() }
    ].filter(c => !q || c.title.toLowerCase().includes(q) || c.sub.toLowerCase().includes(q));

    if (commands.length) groups.push({ label: 'Ações rápidas', items: commands.slice(0, q ? 6 : 4) });

    // 2. Pages
    const pages = NT.state.pages
      .filter(p => !q || p.name.toLowerCase().includes(q))
      .map(p => ({
        id: `page:${p.id}`,
        icon: '📄',
        title: p.name,
        sub: `${NT.store.getPageTasks(p.id).filter(t => !t.done).length} pendentes`,
        run: () => NT.actions.openPage(p.id)
      }));
    if (pages.length) groups.push({ label: 'Páginas', items: pages.slice(0, 6) });

    // 3. Tasks (including block content match!)
    const taskMatches = [];
    NT.state.tasks.forEach(t => {
      const pageName = NT.store.getPageById(t.pageId).name;
      const titleMatch = !q || t.title.toLowerCase().includes(q);
      const tagMatch = q && (t.tags || []).some(tag => tag.toLowerCase().includes(q));
      let blockSnippet = '';
      if (q && !titleMatch) {
        const blk = (t.blocks || []).find(b =>
          S.stripHtml(b.html || '').toLowerCase().includes(q) ||
          S.stripHtml(b.bodyHtml || '').toLowerCase().includes(q)
        );
        if (blk) {
          blockSnippet = S.stripHtml(blk.html || blk.bodyHtml || '').slice(0, 72);
        }
      }
      if (titleMatch || tagMatch || blockSnippet) {
        taskMatches.push({
          id: `task:${t.id}`,
          icon: t.done ? '✓' : '○',
          title: t.title || 'Sem título',
          sub: blockSnippet ? `${pageName} · "${blockSnippet}"` : `${pageName}${t.dueDate ? ' · ' + NT.dates.formatDateLabel(t.dueDate) : ''}`,
          run: () => NT.actions.openTaskPage(t.id)
        });
      }
    });
    if (taskMatches.length) groups.push({ label: 'Tarefas', items: taskMatches.slice(0, q ? 10 : 6) });

    // 4. Subtasks (including subtask block content match!)
    if (q) {
      const subMatches = [];
      NT.state.tasks.forEach(t => {
        (t.subtasks || []).forEach(s => {
          const hit = s.title.toLowerCase().includes(q) ||
            (s.tags || []).some(tag => tag.toLowerCase().includes(q)) ||
            NT.store.blocksMatchQuery(s.blocks, q);
          if (hit) {
            subMatches.push({
              id: `sub:${t.id}:${s.id}`,
              icon: s.done ? '☑' : '☐',
              title: s.title,
              sub: `${t.title} · ${NT.store.getPageById(t.pageId).name}`,
              run: () => {
                NT.actions.openTaskPage(t.id);
                NT.actions.openSubDrawer(s.id);
              }
            });
          }
        });
      });
      if (subMatches.length) groups.push({ label: 'Subtarefas', items: subMatches.slice(0, 8) });
    }

    return groups;
  }

  function renderResults(query = '') {
    const groups = collectItems(query);
    flatItems = [];
    groups.forEach(g => g.items.forEach(item => flatItems.push(item)));

    if (activeIndex >= flatItems.length) activeIndex = 0;

    if (flatItems.length === 0) {
      NT.dom.cmdResults.innerHTML = `<div class="cmd-empty">Nenhum resultado para "${S.escapeHtml(query)}".</div>`;
      return;
    }

    let cursor = 0;
    NT.dom.cmdResults.innerHTML = groups.map(g => {
      const itemsHtml = g.items.map(item => {
        const idx = cursor++;
        return `<button type="button" class="cmd-item ${idx === activeIndex ? 'active' : ''}" data-cmd-idx="${idx}" role="option" aria-selected="${idx === activeIndex}">
          <span class="cmd-item-main">
            <span class="cmd-item-icon" aria-hidden="true">${item.icon}</span>
            <span class="cmd-item-text">
              <span class="cmd-item-title">${S.escapeHtml(item.title)}</span>
              <span class="cmd-item-sub">${S.escapeHtml(item.sub)}</span>
            </span>
          </span>
        </button>`;
      }).join('');
      return `<div class="cmd-group-label">${S.escapeHtml(g.label)}</div>${itemsHtml}`;
    }).join('');
  }

  function open() {
    NT.blocks.closeBlockMenu();
    NT.calendar.closeCalendar();
    NT.toolbar.hideFormatToolbar();
    NT.ui.commandPaletteOpen = true;
    activeIndex = 0;
    NT.dom.cmdOverlay.hidden = false;
    NT.dom.cmdInput.value = '';
    renderResults('');
    setTimeout(() => NT.dom.cmdInput.focus(), 10);
  }

  function close() {
    NT.ui.commandPaletteOpen = false;
    NT.dom.cmdOverlay.hidden = true;
  }

  function runSelected(idx = activeIndex) {
    const item = flatItems[idx];
    if (!item) return;
    close();
    item.run();
  }

  function bindCommandPalette() {
    NT.dom.cmdOverlay.addEventListener('click', e => {
      if (e.target === NT.dom.cmdOverlay) {
        close();
        return;
      }
      const btn = e.target.closest('[data-cmd-idx]');
      if (btn) {
        runSelected(Number(btn.dataset.cmdIdx));
      }
    });

    NT.dom.cmdInput.addEventListener('input', e => {
      activeIndex = 0;
      renderResults(e.target.value);
    });

    NT.dom.cmdInput.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (flatItems.length) {
          activeIndex = (activeIndex + 1) % flatItems.length;
          renderResults(NT.dom.cmdInput.value);
          NT.dom.cmdResults.querySelector('.cmd-item.active')?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (flatItems.length) {
          activeIndex = (activeIndex - 1 + flatItems.length) % flatItems.length;
          renderResults(NT.dom.cmdInput.value);
          NT.dom.cmdResults.querySelector('.cmd-item.active')?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        runSelected(activeIndex);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    });
  }

  NT.commandPalette = {
    open,
    close,
    bindCommandPalette
  };
})(typeof window !== 'undefined' ? window : globalThis);
