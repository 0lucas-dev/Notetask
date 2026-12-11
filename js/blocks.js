((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});
  const C = NT.constants;
  const S = NT.sanitize;
  const M = NT.markdown;
  const I = NT.icons;

  function fallbackCopyText(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.pointerEvents = 'none';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } finally {
      ta.remove();
    }
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard?.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopyText(text));
    }
    return Promise.resolve(fallbackCopyText(text));
  }

  function getBlockContainer(scope) {
    const task = NT.store.getTask(NT.ui.openTaskId);
    if (!task) return null;
    if (scope === 'task') {
      if (!Array.isArray(task.blocks) || task.blocks.length === 0) {
        task.blocks = [NT.store.normalizeBlock({ id: NT.store.uid('blk'), type: 'text' })];
      }
      return { owner: task, rootEl: NT.dom.taskPageView };
    }
    if (scope === 'drawer') {
      const sub = task.subtasks.find(s => s.id === NT.ui.editingSubId);
      if (!sub) return null;
      if (!Array.isArray(sub.blocks) || sub.blocks.length === 0) {
        sub.blocks = [NT.store.normalizeBlock({ id: NT.store.uid('blk'), type: 'text' })];
      }
      return { owner: sub, rootEl: NT.dom.subDrawer };
    }
    return null;
  }

  function closeBlockSubmenu() {
    if (NT.ui.blockMenu) NT.ui.blockMenu.submenu = null;
    NT.dom.blockSubmenuPortal.hidden = true;
    NT.dom.blockSubmenuPortal.innerHTML = '';
    NT.dom.blockMenuPortal.querySelectorAll('.block-menu-item.submenu-active').forEach(n => n.classList.remove('submenu-active'));
  }

  function closeBlockMenu() {
    closeBlockSubmenu();
    NT.ui.blockMenu = null;
    NT.dom.blockMenuPortal.hidden = true;
    NT.dom.blockMenuPortal.innerHTML = '';
    document.querySelectorAll('.notion-block.menu-open').forEach(n => n.classList.remove('menu-open'));
  }

  function renderBlockActionsBody(block, query = '') {
    const q = query.trim().toLowerCase();
    const typeInfo = C.BLOCK_TYPES_CATALOG.find(item => item.type === block.type);
    const typeLabel = typeInfo ? typeInfo.label : 'Texto';
    const isWrapped = block.wrap !== false;
    const canWrap = block.type !== 'divider';

    if (!q) {
      return `
        <div class="block-menu-type-title">${S.escapeHtml(typeLabel)}</div>
        <button type="button" class="block-menu-item" data-block-submenu="turn-into">
          <span class="block-menu-icon">${I.getBlockMenuSvg('turn')}</span>
          <span class="block-menu-item-label">Transformar em</span>
          ${I.CHEVRON_RIGHT_SVG}
        </button>
        <button type="button" class="block-menu-item" data-block-submenu="color">
          <span class="block-menu-icon">${I.getBlockMenuSvg('color')}</span>
          <span class="block-menu-item-label">Cor</span>
          ${I.CHEVRON_RIGHT_SVG}
        </button>
        ${canWrap ? `<button type="button" class="block-menu-item" data-block-cmd="toggle-wrap" aria-pressed="${isWrapped}">
          <span class="block-menu-icon">${I.getBlockMenuSvg('wrap')}</span>
          <span class="block-menu-item-label">Quebra linha</span>
          <span class="block-menu-toggle ${isWrapped ? 'is-on' : ''}" aria-hidden="true"></span>
        </button>` : ''}
        <div class="block-menu-sep"></div>
        <button type="button" class="block-menu-item" data-block-cmd="copy-link">
          <span class="block-menu-icon">${I.getBlockMenuSvg('link')}</span>
          <span class="block-menu-item-label">Link para o bloco</span>
          <span class="block-menu-shortcut">Alt+⇧+L</span>
        </button>
        <button type="button" class="block-menu-item" data-block-cmd="duplicate">
          <span class="block-menu-icon">${I.getBlockMenuSvg('duplicate')}</span>
          <span class="block-menu-item-label">Duplicar</span>
          <span class="block-menu-shortcut">Ctrl+D</span>
        </button>
        <button type="button" class="block-menu-item" data-block-submenu="move">
          <span class="block-menu-icon">${I.getBlockMenuSvg('move')}</span>
          <span class="block-menu-item-label">Mover para</span>
          ${I.CHEVRON_RIGHT_SVG}
        </button>
        <button type="button" class="block-menu-item danger" data-block-cmd="delete">
          <span class="block-menu-icon">${I.getTrashIcon(14)}</span>
          <span class="block-menu-item-label">Excluir</span>
          <span class="block-menu-shortcut">Del</span>
        </button>
      `;
    }

    const actions = [
      ...(canWrap ? [{ label: 'Quebra linha', toggle: isWrapped, icon: I.getBlockMenuSvg('wrap'), attrs: 'data-block-cmd="toggle-wrap"' }] : []),
      { label: 'Link para o bloco', shortcut: 'Alt+⇧+L', icon: I.getBlockMenuSvg('link'), attrs: 'data-block-cmd="copy-link"' },
      { label: 'Duplicar', shortcut: 'Ctrl+D', icon: I.getBlockMenuSvg('duplicate'), attrs: 'data-block-cmd="duplicate"' },
      { label: 'Subir bloco', shortcut: '', icon: '↑', attrs: 'data-block-cmd="move-up"' },
      { label: 'Descer bloco', shortcut: '', icon: '↓', attrs: 'data-block-cmd="move-down"' },
      { label: 'Excluir', shortcut: 'Del', icon: I.getTrashIcon(14), attrs: 'data-block-cmd="delete"', danger: true }
    ].filter(a => a.label.toLowerCase().includes(q));

    const turnMatches = C.BLOCK_TYPES_CATALOG.filter(item => item.turnable && item.label.toLowerCase().includes(q));
    const colorMatches = C.FMT_COLORS.filter(c => c.label.toLowerCase().includes(q));

    let html = '';
    if (actions.length) {
      html += `<div class="block-menu-label">Ações</div>`;
      html += actions.map(a => `
        <button type="button" class="block-menu-item ${a.danger ? 'danger' : ''}" ${a.attrs}>
          <span class="block-menu-icon">${a.icon}</span>
          <span class="block-menu-item-label">${S.escapeHtml(a.label)}</span>
          ${typeof a.toggle === 'boolean'
            ? `<span class="block-menu-toggle ${a.toggle ? 'is-on' : ''}" aria-hidden="true"></span>`
            : (a.shortcut ? `<span class="block-menu-shortcut">${a.shortcut}</span>` : '')}
        </button>
      `).join('');
    }
    if (turnMatches.length) {
      html += `<div class="block-menu-label">Transformar em</div>`;
      html += turnMatches.map(item => {
        const isCurrent = block.type === item.type;
        return `<button type="button" class="block-menu-item ${isCurrent ? 'active' : ''}" data-block-cmd="turn-into" data-type="${item.type}">
          <span class="block-menu-icon">${item.icon}</span>
          <span class="block-menu-item-label">${S.escapeHtml(item.label)}</span>
          ${isCurrent ? '<span class="block-menu-check">✓</span>' : ''}
        </button>`;
      }).join('');
    }
    if (colorMatches.length) {
      html += `<div class="block-menu-label">Cor do texto</div>`;
      html += colorMatches.map(c => `
        <button type="button" class="block-menu-item" data-block-cmd="set-fg" data-color="${c.key}">
          <span class="block-color-badge" style="color:${c.fg};">A</span>
          <span class="block-menu-item-label">${S.escapeHtml(c.label)}</span>
        </button>
      `).join('');
    }
    return html || `<div class="block-menu-empty">Nenhuma ação encontrada</div>`;
  }

  function openBlockSubmenu(kind, triggerEl) {
    if (!NT.ui.blockMenu) return;
    const { scope, blockId } = NT.ui.blockMenu;
    const ctx = getBlockContainer(scope);
    const block = ctx?.owner.blocks.find(b => b.id === blockId);
    if (!block) return;

    NT.ui.blockMenu.submenu = kind;
    NT.dom.blockMenuPortal.querySelectorAll('.block-menu-item.submenu-active').forEach(n => n.classList.remove('submenu-active'));
    triggerEl?.classList.add('submenu-active');

    let html = '';
    if (kind === 'turn-into') {
      const turnItems = C.BLOCK_TYPES_CATALOG.filter(item => item.turnable);
      html = `
        <div class="block-menu-label">Transformar em</div>
        ${turnItems.map(item => {
          const isCurrent = block.type === item.type;
          return `<button type="button" class="block-menu-item ${isCurrent ? 'active' : ''}" data-block-cmd="turn-into" data-type="${item.type}">
            <span class="block-menu-icon">${item.icon}</span>
            <span class="block-menu-item-label">${S.escapeHtml(item.label)}</span>
            ${isCurrent ? '<span class="block-menu-check">✓</span>' : ''}
          </button>`;
        }).join('')}
      `;
    } else if (kind === 'color') {
      const curFg = block.textColor || 'default';
      const curBg = block.bgColor || 'default';
      html = `
        <div class="block-menu-label">Cor do texto</div>
        ${C.FMT_COLORS.map(c => `
          <button type="button" class="block-menu-item ${curFg === c.key ? 'active' : ''}" data-block-cmd="set-fg" data-color="${c.key}">
            <span class="block-color-badge" style="color:${c.fg};">A</span>
            <span class="block-menu-item-label">${S.escapeHtml(c.label)}</span>
            ${curFg === c.key ? '<span class="block-menu-check">✓</span>' : ''}
          </button>
        `).join('')}
        <div class="block-menu-sep"></div>
        <div class="block-menu-label">Cor de fundo</div>
        ${C.FMT_COLORS.map(c => `
          <button type="button" class="block-menu-item ${curBg === c.key ? 'active' : ''}" data-block-cmd="set-bg" data-color="${c.key}">
            <span class="block-color-badge" style="background:${c.key === 'default' ? 'transparent' : c.bg};color:var(--text);">A</span>
            <span class="block-menu-item-label">${S.escapeHtml(c.label)}</span>
            ${curBg === c.key ? '<span class="block-menu-check">✓</span>' : ''}
          </button>
        `).join('')}
      `;
    } else if (kind === 'move') {
      const idx = ctx.owner.blocks.findIndex(b => b.id === blockId);
      const canUp = idx > 0;
      const canDown = idx >= 0 && idx < ctx.owner.blocks.length - 1;
      const task = NT.store.getTask(NT.ui.openTaskId);
      const targets = [];
      if (task) {
        if (scope !== 'task') {
          targets.push({ targetScope: 'task', targetSubId: '', label: `Anotações: ${task.title}` });
        }
        (task.subtasks || []).forEach(s => {
          if (!(scope === 'drawer' && s.id === NT.ui.editingSubId)) {
            targets.push({ targetScope: 'sub', targetSubId: s.id, label: s.title });
          }
        });
      }
      html = `
        <div class="block-menu-label">Posição</div>
        <button type="button" class="block-menu-item" data-block-cmd="move-up" ${canUp ? '' : 'disabled'}>
          <span class="block-menu-icon">↑</span>
          <span class="block-menu-item-label">Subir bloco</span>
        </button>
        <button type="button" class="block-menu-item" data-block-cmd="move-down" ${canDown ? '' : 'disabled'}>
          <span class="block-menu-icon">↓</span>
          <span class="block-menu-item-label">Descer bloco</span>
        </button>
        ${targets.length ? `
          <div class="block-menu-sep"></div>
          <div class="block-menu-label">Mover para</div>
          ${targets.map(t => `
            <button type="button" class="block-menu-item" data-block-cmd="move-to" data-target-scope="${t.targetScope}" data-target-sub-id="${S.escapeHtml(t.targetSubId)}">
              <span class="block-menu-icon">↳</span>
              <span class="block-menu-item-label">${S.escapeHtml(t.label)}</span>
            </button>
          `).join('')}
        ` : ''}
      `;
    }

    NT.dom.blockSubmenuPortal.innerHTML = html;
    NT.dom.blockSubmenuPortal.hidden = false;
    NT.dom.blockSubmenuPortal.scrollTop = 0;

    const menuRect = NT.dom.blockMenuPortal.getBoundingClientRect();
    const trigRect = triggerEl.getBoundingClientRect();
    const subRect = NT.dom.blockSubmenuPortal.getBoundingClientRect();
    const margin = 10;

    let left = menuRect.right + 6;
    if (left + subRect.width > window.innerWidth - margin) {
      left = menuRect.left - subRect.width - 6;
    }
    left = Math.max(margin, left);

    let top = trigRect.top - 6;
    if (top + subRect.height > window.innerHeight - margin) {
      top = Math.max(margin, window.innerHeight - subRect.height - margin);
    }

    NT.dom.blockSubmenuPortal.style.left = `${Math.round(left)}px`;
    NT.dom.blockSubmenuPortal.style.top = `${Math.round(top)}px`;
  }

  function openBlockMenu(scope, blockId, mode, anchorEl) {
    const ctx = getBlockContainer(scope);
    const block = ctx?.owner.blocks.find(b => b.id === blockId);
    if (!block) return;

    closeBlockSubmenu();
    NT.ui.blockMenu = { scope, blockId, mode, submenu: null };
    document.querySelectorAll('.notion-block.menu-open').forEach(n => n.classList.remove('menu-open'));
    ctx.rootEl.querySelector(`.notion-block[data-block-scope="${scope}"][data-block-id="${blockId}"]`)?.classList.add('menu-open');

    if (mode === 'add') {
      NT.dom.blockMenuPortal.innerHTML = `
        <div class="block-menu-label">Inserir bloco</div>
        ${C.BLOCK_TYPES_CATALOG.map(item => `
          <button type="button" class="block-menu-item" data-block-cmd="insert" data-type="${item.type}">
            <span class="block-menu-icon">${item.icon}</span>
            <span class="block-menu-item-label">${S.escapeHtml(item.label)}</span>
          </button>
        `).join('')}
      `;
    } else {
      NT.dom.blockMenuPortal.innerHTML = `
        <div class="block-menu-search-wrap">
          <input type="text" class="block-menu-search" id="blockMenuSearchInput" placeholder="Pesquisar ações..." autocomplete="off">
        </div>
        <div id="blockMenuActionsBody">
          ${renderBlockActionsBody(block, '')}
        </div>
      `;
    }

    NT.dom.blockMenuPortal.hidden = false;
    NT.dom.blockMenuPortal.scrollTop = 0;

    const anchorRect = anchorEl.getBoundingClientRect();
    const menuRect = NT.dom.blockMenuPortal.getBoundingClientRect();
    const margin = 10;

    let left = anchorRect.left;
    if (left + menuRect.width > window.innerWidth - margin) {
      left = window.innerWidth - menuRect.width - margin;
    }
    left = Math.max(margin, left);

    let top = anchorRect.bottom + 6;
    if (top + menuRect.height > window.innerHeight - margin) {
      const aboveTop = anchorRect.top - menuRect.height - 6;
      top = aboveTop >= margin ? aboveTop : Math.max(margin, window.innerHeight - menuRect.height - margin);
    }

    NT.dom.blockMenuPortal.style.left = `${Math.round(left)}px`;
    NT.dom.blockMenuPortal.style.top = `${Math.round(top)}px`;

    if (mode === 'actions') {
      document.getElementById('blockMenuSearchInput')?.focus();
    }
  }

  function renderNotionBlock(block, scope = 'drawer', index = 0, allBlocks = []) {
    const isMenuOpen = NT.ui.blockMenu?.scope === scope && NT.ui.blockMenu.blockId === block.id;
    const isFocused = NT.ui.focusedBlockKey === `${scope}:${block.id}`;
    const isToggle = C.TOGGLE_BLOCK_TYPES.has(block.type);

    const placeholders = {
      text: "Digite '/' para blocos ou '# ', '[] ', '- '...",
      h1: 'Título 1',
      h2: 'Título 2',
      h3: 'Título 3',
      todo: 'Tarefa...',
      bullet: 'Item da lista...',
      numbered: 'Item numerado...',
      toggle: 'Lista de alternantes...',
      toggle_h1: 'Título alternante 1',
      toggle_h2: 'Título alternante 2',
      toggle_h3: 'Título alternante 3',
      code: 'Escreva código...',
      quote: 'Citação...',
      callout: 'Frase de destaque...',
      copy: 'Texto para copiar...'
    };

    let contentHtml = '';
    if (block.type === 'divider') {
      contentHtml = `<div class="block-divider-line"></div>`;
    } else if (isToggle) {
      contentHtml = `
        <div class="block-toggle-wrap">
          <div class="block-toggle-header">
            <button type="button" class="block-toggle-btn" data-block-action="toggle-collapse" aria-label="Abrir ou recolher lista">
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                <path d="M4 2.5L8.5 6L4 9.5V2.5Z" fill="currentColor"/>
              </svg>
            </button>
            <div
              class="block-editable rich-notes"
              contenteditable="true"
              data-block-editable
              data-placeholder="${S.escapeHtml(placeholders[block.type] || placeholders.toggle)}"
            >${block.html ? S.sanitizeRichHtml(block.html) : ''}</div>
          </div>
          ${block.open ? `<div
            class="block-toggle-body rich-notes"
            contenteditable="true"
            data-block-toggle-body
            data-placeholder="Escreva ou cole tabelas dentro desta lista..."
          >${block.bodyHtml ? S.sanitizeRichHtml(block.bodyHtml) : ''}</div>` : ''}
        </div>
      `;
    } else {
      let prefixHtml = '';
      if (block.type === 'todo') {
        prefixHtml = `<button type="button" class="sub-check block-todo-check" data-block-action="toggle-todo" aria-label="Marcar tarefa">
          <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 6.2L4.9 8.6L9.6 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>`;
      } else if (block.type === 'bullet') {
        prefixHtml = `<span class="block-bullet-dot" aria-hidden="true"></span>`;
      } else if (block.type === 'numbered') {
        let num = 1;
        for (let i = index - 1; i >= 0; i--) {
          if (allBlocks[i]?.type === 'numbered') num++;
          else break;
        }
        prefixHtml = `<span class="block-num-index" aria-hidden="true">${num}.</span>`;
      } else if (block.type === 'callout') {
        prefixHtml = `<span class="block-callout-icon" aria-hidden="true">
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.4"/>
            <path d="M8 7.2V11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <circle cx="8" cy="4.9" r="0.85" fill="currentColor"/>
          </svg>
        </span>`;
      }

      contentHtml = `
        ${prefixHtml}
        <div
          class="block-editable rich-notes"
          contenteditable="true"
          data-block-editable
          data-placeholder="${S.escapeHtml(placeholders[block.type] || placeholders.text)}"
        >${block.html ? S.sanitizeRichHtml(block.html) : ''}</div>
        ${block.type === 'copy' ? `<button type="button" class="block-copy-btn" data-block-action="copy-text" title="Copiar texto" aria-label="Copiar texto">
          <svg class="copy-icon-default" width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="5.5" y="5.5" width="8" height="8" rx="1.6" stroke="currentColor" stroke-width="1.4"/>
            <path d="M10.5 5.5V3.8C10.5 3.1 9.9 2.5 9.2 2.5H3.8C3.1 2.5 2.5 3.1 2.5 3.8V9.2C2.5 9.9 3.1 10.5 3.8 10.5H5.5" stroke="currentColor" stroke-width="1.4"/>
          </svg>
          <svg class="copy-icon-done" width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M3.2 8.4L6.4 11.6L12.8 4.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span class="block-copy-label">Copiar</span>
        </button>` : ''}
      `;
    }

    return `<div
      class="notion-block ${block.done ? 'is-done' : ''} ${block.open ? 'toggle-open' : ''} ${block.wrap === false ? 'no-wrap' : ''} ${isMenuOpen ? 'menu-open' : ''} ${isFocused ? 'block-focused' : ''}"
      data-block-id="${S.escapeHtml(block.id)}"
      data-block-scope="${scope}"
      data-block-type="${S.escapeHtml(block.type)}"
      ${block.textColor ? `data-block-fg="${S.escapeHtml(block.textColor)}"` : ''}
      ${block.bgColor ? `data-block-bg="${S.escapeHtml(block.bgColor)}"` : ''}
      draggable="true"
    >
      <div class="block-gutter">
        <button type="button" class="block-gutter-btn" data-block-action="open-add" title="Adicionar bloco abaixo" aria-label="Adicionar bloco">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
            <path d="M8 3.25V12.75M3.25 8H12.75" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
        </button>
        <button type="button" class="block-gutter-btn block-drag-handle" data-block-action="open-actions" title="Arrastar para mover ou clicar para opções" aria-label="Opções do bloco">
          <svg width="12" height="14" viewBox="0 0 12 16" fill="none">
            <circle cx="3.5" cy="3.5" r="1.15" fill="currentColor"/>
            <circle cx="8.5" cy="3.5" r="1.15" fill="currentColor"/>
            <circle cx="3.5" cy="8" r="1.15" fill="currentColor"/>
            <circle cx="8.5" cy="8" r="1.15" fill="currentColor"/>
            <circle cx="3.5" cy="12.5" r="1.15" fill="currentColor"/>
            <circle cx="8.5" cy="12.5" r="1.15" fill="currentColor"/>
          </svg>
        </button>
      </div>

      <div class="block-content-wrap">
        ${contentHtml}
      </div>
    </div>`;
  }

  function focusBlockEditable(scope, blockId, atEnd = true) {
    const ctx = getBlockContainer(scope);
    if (!ctx) return;
    const editable = ctx.rootEl.querySelector(`.notion-block[data-block-scope="${scope}"][data-block-id="${blockId}"] [data-block-editable]`);
    if (!editable) return;
    editable.focus();
    const range = document.createRange();
    range.selectNodeContents(editable);
    range.collapse(!atEnd);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }

  function highlightBlockById(blockId) {
    if (!blockId) return;
    const el = document.querySelector(`.notion-block[data-block-id="${CSS.escape(blockId)}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.remove('block-deeplink-highlight');
    void el.offsetWidth;
    el.classList.add('block-deeplink-highlight');
    setTimeout(() => el.classList.remove('block-deeplink-highlight'), 2400);
  }

  function insertNewBlockAfter(owner, afterBlockId, type) {
    const idx = owner.blocks.findIndex(b => b.id === afterBlockId);
    const isTable = type === 'table';
    const newBlock = {
      id: NT.store.uid('blk'),
      type: isTable ? 'text' : type,
      html: isTable
        ? '<table><tbody><tr><td>Coluna 1</td><td>Coluna 2</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table>'
        : '',
      bodyHtml: '',
      textColor: '',
      bgColor: '',
      open: C.TOGGLE_BLOCK_TYPES.has(type),
      done: false,
      wrap: true
    };
    const insertIdx = idx === -1 ? owner.blocks.length : idx + 1;
    owner.blocks.splice(insertIdx, 0, newBlock);
    return newBlock;
  }

  function copyBlockLink(scope, blockId) {
    const params = new URLSearchParams();
    params.set('task', NT.ui.openTaskId || '');
    params.set('scope', scope);
    if (scope === 'drawer' && NT.ui.editingSubId) {
      params.set('sub', NT.ui.editingSubId);
    }
    params.set('block', blockId);
    const base = window.location.href.split('#')[0];
    const url = `${base}#${params.toString()}`;
    copyTextToClipboard(url);
    NT.uiHelpers.showToast('Link do bloco copiado!');
  }

  function rerenderBlockEditor(scope) {
    const ctx = getBlockContainer(scope);
    if (!ctx) return;
    const editorId = scope === 'task' ? 'taskBlockEditor' : 'drawerBlockEditor';
    const editor = ctx.rootEl.querySelector(`#${editorId}`);
    if (!editor) {
      NT.render.renderAll();
      return;
    }
    editor.innerHTML = `
      ${ctx.owner.blocks.map((b, i) => renderNotionBlock(b, scope, i, ctx.owner.blocks)).join('')}
      <div class="notion-editor-tail" data-editor-append="${scope}" title="Clique para adicionar um bloco">
        <span class="notion-editor-tail-hint">+ Clique para adicionar um bloco...</span>
      </div>
    `;
  }

  function updateSubtaskChecklistBadge(sub) {
    if (!sub) return;
    const row = NT.dom.taskPageView.querySelector(`.subtask-row[data-sub-id="${CSS.escape(sub.id)}"]`);
    if (!row) return;
    const todoBlocks = (sub.blocks || []).filter(b => b.type === 'todo');
    const done = todoBlocks.filter(b => b.done).length;
    const badge = row.querySelector('[data-sub-steps-chip]');
    if (badge && todoBlocks.length > 0) {
      badge.textContent = `${done}/${todoBlocks.length} passos`;
    }
  }

  function executeBlockMenuCommand(cmdBtn) {
    if (!cmdBtn || !NT.ui.blockMenu) return;
    const { scope, blockId } = NT.ui.blockMenu;
    const ctx = getBlockContainer(scope);
    if (!ctx) return;
    const { owner } = ctx;

    const cmd = cmdBtn.dataset.blockCmd;
    const type = cmdBtn.dataset.type;
    const idx = owner.blocks.findIndex(b => b.id === blockId);
    const block = owner.blocks[idx];

    if (cmd === 'toggle-wrap') {
      if (!block) return;
      block.wrap = block.wrap === false;
      NT.store.save();
      const blkEl = ctx.rootEl.querySelector(`.notion-block[data-block-scope="${scope}"][data-block-id="${CSS.escape(block.id)}"]`);
      blkEl?.classList.toggle('no-wrap', block.wrap === false);
      const body = document.getElementById('blockMenuActionsBody');
      const searchVal = document.getElementById('blockMenuSearchInput')?.value || '';
      if (body) body.innerHTML = renderBlockActionsBody(block, searchVal);
      return;
    }

    closeBlockMenu();
    if (!block) return;

    if (cmd === 'insert') {
      NT.store.pushUndo('Inserir bloco');
      const currentPlain = (block.html || '').replace(/<[^>]*>/g, '').trim();
      let targetId;
      if (currentPlain === '/' || (currentPlain === '' && block.type === 'text' && type !== 'divider')) {
        if (type === 'table') {
          block.type = 'text';
          block.html = '<table><tbody><tr><td>Coluna 1</td><td>Coluna 2</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table>';
        } else {
          block.type = type;
          block.html = '';
          if (C.TOGGLE_BLOCK_TYPES.has(type)) block.open = true;
        }
        targetId = block.id;
      } else {
        const created = insertNewBlockAfter(owner, block.id, type);
        targetId = created.id;
      }
      NT.store.saveNow();
      rerenderBlockEditor(scope);
      focusBlockEditable(scope, targetId, true);
    } else if (cmd === 'turn-into') {
      NT.store.pushUndo('Transformar bloco');
      block.type = type;
      if (C.TOGGLE_BLOCK_TYPES.has(type)) block.open = true;
      NT.store.saveNow();
      rerenderBlockEditor(scope);
      focusBlockEditable(scope, block.id, true);
    } else if (cmd === 'set-fg') {
      const color = cmdBtn.dataset.color || 'default';
      block.textColor = color === 'default' ? '' : color;
      NT.store.save();
      const blkEl = ctx.rootEl.querySelector(`.notion-block[data-block-scope="${scope}"][data-block-id="${CSS.escape(block.id)}"]`);
      if (blkEl) {
        if (block.textColor) blkEl.setAttribute('data-block-fg', block.textColor);
        else blkEl.removeAttribute('data-block-fg');
      }
      focusBlockEditable(scope, block.id, true);
    } else if (cmd === 'set-bg') {
      const color = cmdBtn.dataset.color || 'default';
      block.bgColor = color === 'default' ? '' : color;
      NT.store.save();
      const blkEl = ctx.rootEl.querySelector(`.notion-block[data-block-scope="${scope}"][data-block-id="${CSS.escape(block.id)}"]`);
      if (blkEl) {
        if (block.bgColor) blkEl.setAttribute('data-block-bg', block.bgColor);
        else blkEl.removeAttribute('data-block-bg');
      }
      focusBlockEditable(scope, block.id, true);
    } else if (cmd === 'copy-link') {
      copyBlockLink(scope, block.id);
    } else if (cmd === 'duplicate') {
      NT.store.pushUndo('Duplicar bloco');
      const copy = { ...block, id: NT.store.uid('blk') };
      owner.blocks.splice(idx + 1, 0, copy);
      NT.store.saveNow();
      rerenderBlockEditor(scope);
      focusBlockEditable(scope, copy.id, true);
    } else if (cmd === 'move-up' && idx > 0) {
      NT.store.pushUndo('Mover bloco');
      const [moved] = owner.blocks.splice(idx, 1);
      owner.blocks.splice(idx - 1, 0, moved);
      NT.store.saveNow();
      rerenderBlockEditor(scope);
      focusBlockEditable(scope, moved.id, true);
    } else if (cmd === 'move-down' && idx < owner.blocks.length - 1) {
      NT.store.pushUndo('Mover bloco');
      const [moved] = owner.blocks.splice(idx, 1);
      owner.blocks.splice(idx + 1, 0, moved);
      NT.store.saveNow();
      rerenderBlockEditor(scope);
      focusBlockEditable(scope, moved.id, true);
    } else if (cmd === 'move-to') {
      const task = NT.store.getTask(NT.ui.openTaskId);
      if (!task) return;
      const targetScope = cmdBtn.dataset.targetScope;
      const targetSubId = cmdBtn.dataset.targetSubId;
      let destOwner = null;
      if (targetScope === 'task') {
        if (!Array.isArray(task.blocks)) task.blocks = [];
        destOwner = task;
      } else if (targetScope === 'sub') {
        const sub = task.subtasks.find(s => s.id === targetSubId);
        if (sub) {
          if (!Array.isArray(sub.blocks)) sub.blocks = [];
          destOwner = sub;
        }
      }
      if (!destOwner) return;
      NT.store.pushUndo('Mover bloco');
      const [moved] = owner.blocks.splice(idx, 1);
      if (owner.blocks.length === 0) {
        owner.blocks.push(NT.store.normalizeBlock({ id: NT.store.uid('blk'), type: 'text' }));
      }
      destOwner.blocks.push(moved);
      NT.store.saveNow();
      NT.render.renderAll();
      NT.uiHelpers.showToast('Bloco movido!');
    } else if (cmd === 'delete') {
      NT.store.pushUndo('Excluir bloco');
      owner.blocks = owner.blocks.filter(b => b.id !== block.id);
      if (owner.blocks.length === 0) {
        owner.blocks.push(NT.store.normalizeBlock({ id: NT.store.uid('blk'), type: 'text' }));
      }
      NT.store.saveNow();
      rerenderBlockEditor(scope);
    }
  }

  function bindBlockMenuPortals() {
    NT.dom.blockMenuPortal.addEventListener('click', e => {
      const subBtn = e.target.closest('[data-block-submenu]');
      if (subBtn) {
        openBlockSubmenu(subBtn.dataset.blockSubmenu, subBtn);
        return;
      }
      const cmdBtn = e.target.closest('[data-block-cmd]');
      if (cmdBtn) executeBlockMenuCommand(cmdBtn);
    });

    NT.dom.blockMenuPortal.addEventListener('mouseover', e => {
      if (!NT.ui.blockMenu || NT.ui.blockMenu.mode !== 'actions') return;
      const subBtn = e.target.closest('[data-block-submenu]');
      if (subBtn) {
        if (NT.ui.blockMenu.submenu !== subBtn.dataset.blockSubmenu) {
          openBlockSubmenu(subBtn.dataset.blockSubmenu, subBtn);
        }
        return;
      }
      if (e.target.closest('[data-block-cmd]')) {
        closeBlockSubmenu();
      }
    });

    NT.dom.blockMenuPortal.addEventListener('input', e => {
      if (e.target.id !== 'blockMenuSearchInput' || !NT.ui.blockMenu) return;
      const ctx = getBlockContainer(NT.ui.blockMenu.scope);
      const block = ctx?.owner.blocks.find(b => b.id === NT.ui.blockMenu.blockId);
      const body = document.getElementById('blockMenuActionsBody');
      if (!block || !body) return;
      closeBlockSubmenu();
      body.innerHTML = renderBlockActionsBody(block, e.target.value);
    });

    NT.dom.blockSubmenuPortal.addEventListener('click', e => {
      const cmdBtn = e.target.closest('[data-block-cmd]');
      if (cmdBtn) executeBlockMenuCommand(cmdBtn);
    });

    document.addEventListener('mousedown', e => {
      if (
        NT.ui.blockMenu &&
        !e.target.closest('#blockMenuPortal') &&
        !e.target.closest('#blockSubmenuPortal') &&
        !e.target.closest('[data-block-action="open-add"]') &&
        !e.target.closest('[data-block-action="open-actions"]')
      ) {
        closeBlockMenu();
      }
    });
  }

  function bindNotionBlockEditor(rootEl, scope) {
    rootEl.addEventListener('click', e => {
      const ctx = getBlockContainer(scope);
      if (!ctx) return;
      const { owner } = ctx;

      const blkActBtn = e.target.closest('[data-block-action]');
      if (blkActBtn) {
        const blockEl = e.target.closest(`.notion-block[data-block-scope="${scope}"]`);
        if (!blockEl) return;
        const blockId = blockEl.dataset.blockId;
        const block = owner.blocks.find(b => b.id === blockId);
        if (!block) return;
        const act = blkActBtn.dataset.blockAction;

        if (act === 'open-add') {
          if (NT.ui.blockMenu?.scope === scope && NT.ui.blockMenu.blockId === blockId && NT.ui.blockMenu.mode === 'add') {
            closeBlockMenu();
          } else {
            openBlockMenu(scope, blockId, 'add', blkActBtn);
          }
        } else if (act === 'open-actions') {
          if (NT.ui.blockMenu?.scope === scope && NT.ui.blockMenu.blockId === blockId && NT.ui.blockMenu.mode === 'actions') {
            closeBlockMenu();
          } else {
            openBlockMenu(scope, blockId, 'actions', blkActBtn);
          }
        } else if (act === 'toggle-todo') {
          // Granular DOM update — preserves scroll & avoids full re-render
          block.done = !block.done;
          blockEl.classList.toggle('is-done', block.done);
          NT.store.save();
          if (scope === 'drawer') updateSubtaskChecklistBadge(owner);
        } else if (act === 'toggle-collapse') {
          // Granular DOM update for toggle blocks
          block.open = !block.open;
          blockEl.classList.toggle('toggle-open', block.open);
          const wrap = blockEl.querySelector('.block-toggle-wrap');
          const existingBody = wrap?.querySelector('[data-block-toggle-body]');
          if (block.open && wrap && !existingBody) {
            const bodyDiv = document.createElement('div');
            bodyDiv.className = 'block-toggle-body rich-notes';
            bodyDiv.contentEditable = 'true';
            bodyDiv.setAttribute('data-block-toggle-body', '');
            bodyDiv.setAttribute('data-placeholder', 'Escreva ou cole tabelas dentro desta lista...');
            bodyDiv.innerHTML = block.bodyHtml ? S.sanitizeRichHtml(block.bodyHtml) : '';
            wrap.appendChild(bodyDiv);
          } else if (!block.open && existingBody) {
            existingBody.remove();
          }
          NT.store.save();
        } else if (act === 'copy-text') {
          const editable = blockEl.querySelector('[data-block-editable]');
          const wasNoWrap = blockEl.classList.contains('no-wrap');
          if (wasNoWrap) blockEl.classList.remove('no-wrap');
          const text = (editable ? editable.innerText : '').replace(/\u00a0/g, ' ').replace(/\n+$/, '');
          if (wasNoWrap) blockEl.classList.add('no-wrap');
          if (!text.trim()) {
            NT.uiHelpers.showToast('Nenhum texto para copiar');
            editable?.focus();
            return;
          }
          copyTextToClipboard(text).then(() => {
            blkActBtn.classList.add('copied');
            const label = blkActBtn.querySelector('.block-copy-label');
            if (label) label.textContent = 'Copiado!';
            NT.uiHelpers.showToast('Texto copiado!');
            clearTimeout(blkActBtn._copyTimer);
            blkActBtn._copyTimer = setTimeout(() => {
              blkActBtn.classList.remove('copied');
              if (label) label.textContent = 'Copiar';
            }, 1600);
          });
        }
        return;
      }

      const appendArea = e.target.closest(`[data-editor-append="${scope}"]`);
      if (appendArea || e.target.dataset?.editorScope === scope) {
        const last = owner.blocks[owner.blocks.length - 1];
        const lastPlain = (last?.html || '').replace(/<[^>]*>/g, '').replace(/\u00a0/g, ' ').trim();
        const lastHasTable = /<table\b/i.test(last?.html || '');
        const isEmptyTextBlock = last && last.type === 'text' && !lastPlain && !lastHasTable;

        if (isEmptyTextBlock) {
          focusBlockEditable(scope, last.id, true);
        } else {
          const created = insertNewBlockAfter(owner, last?.id, 'text');
          NT.store.save();
          rerenderBlockEditor(scope);
          focusBlockEditable(scope, created.id, false);
        }
      }
    });

    rootEl.addEventListener('focusin', e => {
      const blk = e.target.closest(`.notion-block[data-block-scope="${scope}"]`);
      const nextKey = blk ? `${scope}:${blk.dataset.blockId}` : null;
      if (NT.ui.focusedBlockKey !== nextKey) {
        rootEl.querySelectorAll('.notion-block.block-focused').forEach(n => n.classList.remove('block-focused'));
        NT.ui.focusedBlockKey = nextKey;
        blk?.classList.add('block-focused');
      }
    });

    rootEl.addEventListener('input', e => {
      const isMainEditable = e.target.hasAttribute('data-block-editable');
      const isToggleBody = e.target.hasAttribute('data-block-toggle-body');
      if (!isMainEditable && !isToggleBody) return;
      const blk = e.target.closest(`.notion-block[data-block-scope="${scope}"]`);
      if (!blk) return;
      const ctx = getBlockContainer(scope);
      if (!ctx) return;
      const blockId = blk.dataset.blockId;
      const block = ctx.owner.blocks.find(b => b.id === blockId);
      if (!block) return;

      if (isToggleBody) {
        block.bodyHtml = S.readRichEditorHtml(e.target);
        NT.store.save();
        return;
      }

      // Markdown block shortcut conversion on plain text blocks
      if (block.type === 'text' && !e.target.querySelector('table')) {
        const plainText = (e.target.textContent || '');
        const shortcut = M.detectBlockShortcut(plainText);
        if (shortcut) {
          closeBlockMenu();
          if (shortcut.type === 'divider') {
            block.type = 'divider';
            block.html = '';
            const created = insertNewBlockAfter(ctx.owner, block.id, 'text');
            NT.store.saveNow();
            rerenderBlockEditor(scope);
            focusBlockEditable(scope, created.id, false);
            return;
          }
          block.type = shortcut.type;
          if (typeof shortcut.done === 'boolean') block.done = shortcut.done;
          block.html = shortcut.restText ? S.escapeHtml(shortcut.restText) : '';
          NT.store.saveNow();
          rerenderBlockEditor(scope);
          focusBlockEditable(scope, block.id, true);
          return;
        }
      }

      block.html = S.readRichEditorHtml(e.target);
      NT.store.save();

      if ((e.target.textContent || '').trim() === '/') {
        if (!NT.ui.blockMenu || NT.ui.blockMenu.scope !== scope || NT.ui.blockMenu.blockId !== blockId) {
          openBlockMenu(scope, blockId, 'add', e.target);
        }
      } else if (NT.ui.blockMenu?.scope === scope && NT.ui.blockMenu.blockId === blockId && NT.ui.blockMenu.mode === 'add') {
        closeBlockMenu();
      }
    });

    rootEl.addEventListener('keydown', e => {
      if (!e.target.hasAttribute('data-block-editable')) return;
      const blk = e.target.closest(`.notion-block[data-block-scope="${scope}"]`);
      if (!blk) return;
      const ctx = getBlockContainer(scope);
      if (!ctx) return;
      const { owner } = ctx;
      const blockId = blk.dataset.blockId;
      const idx = owner.blocks.findIndex(b => b.id === blockId);
      const block = owner.blocks[idx];
      if (!block) return;

      const inTable = Boolean(window.getSelection()?.anchorNode?.parentElement?.closest('table'));

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        NT.store.pushUndo('Duplicar bloco');
        const copy = { ...block, id: NT.store.uid('blk') };
        owner.blocks.splice(idx + 1, 0, copy);
        NT.store.saveNow();
        rerenderBlockEditor(scope);
        focusBlockEditable(scope, copy.id, true);
        return;
      }

      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        copyBlockLink(scope, block.id);
        return;
      }

      // ArrowUp / ArrowDown navigation across blocks
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.shiftKey && !e.altKey && !inTable) {
        const sel = window.getSelection();
        if (sel && sel.isCollapsed) {
          const textLen = (e.target.textContent || '').length;
          if (e.key === 'ArrowUp' && idx > 0 && (sel.anchorOffset === 0 || textLen === 0)) {
            const prev = owner.blocks.slice(0, idx).reverse().find(b => b.type !== 'divider');
            if (prev) {
              e.preventDefault();
              focusBlockEditable(scope, prev.id, true);
              return;
            }
          }
          if (e.key === 'ArrowDown' && idx < owner.blocks.length - 1) {
            const atEnd = textLen === 0 || (sel.anchorNode === e.target && sel.anchorOffset >= e.target.childNodes.length) ||
              (sel.anchorNode.nodeType === 3 && sel.anchorOffset === sel.anchorNode.length && !sel.anchorNode.nextSibling);
            if (atEnd) {
              const next = owner.blocks.slice(idx + 1).find(b => b.type !== 'divider');
              if (next) {
                e.preventDefault();
                focusBlockEditable(scope, next.id, false);
                return;
              }
            }
          }
        }
      }

      const allowMultilineEnter = block.type === 'code' || (block.type === 'copy' && block.wrap !== false);
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !inTable && !allowMultilineEnter) {
        e.preventDefault();
        closeBlockMenu();
        const nextType = (block.type === 'todo' || block.type === 'bullet' || block.type === 'numbered') ? block.type : 'text';
        const created = insertNewBlockAfter(owner, block.id, nextType);
        NT.store.save();
        rerenderBlockEditor(scope);
        focusBlockEditable(scope, created.id, false);
        return;
      }

      if (e.key === 'Backspace') {
        const plain = (e.target.textContent || '').trim();
        const hasTable = Boolean(e.target.querySelector('table'));
        if (!plain && !hasTable) {
          if (block.type !== 'text') {
            e.preventDefault();
            block.type = 'text';
            NT.store.save();
            rerenderBlockEditor(scope);
            focusBlockEditable(scope, block.id, false);
          } else if (owner.blocks.length > 1) {
            e.preventDefault();
            NT.store.pushUndo('Excluir bloco');
            owner.blocks.splice(idx, 1);
            const focusTarget = owner.blocks[Math.max(0, idx - 1)];
            NT.store.saveNow();
            rerenderBlockEditor(scope);
            if (focusTarget) focusBlockEditable(scope, focusTarget.id, idx > 0);
          }
        }
      }
    });

    let draggedBlockId = null;

    rootEl.addEventListener('dragstart', e => {
      const blk = e.target.closest(`.notion-block[data-block-scope="${scope}"]`);
      if (!blk) return;
      if ((e.target.closest('[data-block-editable]') || e.target.closest('[data-block-toggle-body]') || e.target.closest('.block-copy-btn')) && !e.target.closest('.block-drag-handle')) {
        e.preventDefault();
        return;
      }
      draggedBlockId = blk.dataset.blockId;
      blk.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', `block:${draggedBlockId}`);
      e.stopPropagation();
    });

    rootEl.addEventListener('dragend', e => {
      const blk = e.target.closest(`.notion-block[data-block-scope="${scope}"]`);
      blk?.classList.remove('dragging');
      draggedBlockId = null;
      rootEl.querySelectorAll('.notion-block.drag-over').forEach(n => n.classList.remove('drag-over'));
    });

    rootEl.addEventListener('dragover', e => {
      const blk = e.target.closest(`.notion-block[data-block-scope="${scope}"]`);
      if (!blk || !draggedBlockId || blk.dataset.blockId === draggedBlockId) return;
      e.preventDefault();
      rootEl.querySelectorAll('.notion-block.drag-over').forEach(n => {
        if (n !== blk) n.classList.remove('drag-over');
      });
      blk.classList.add('drag-over');
    });

    rootEl.addEventListener('drop', e => {
      const targetBlk = e.target.closest(`.notion-block[data-block-scope="${scope}"]`);
      if (!targetBlk || !draggedBlockId) return;
      e.preventDefault();
      targetBlk.classList.remove('drag-over');
      const ctx = getBlockContainer(scope);
      if (!ctx) return;
      const { owner } = ctx;
      const fromIdx = owner.blocks.findIndex(b => b.id === draggedBlockId);
      const toIdx = owner.blocks.findIndex(b => b.id === targetBlk.dataset.blockId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
      NT.store.pushUndo('Reordenar blocos');
      const [moved] = owner.blocks.splice(fromIdx, 1);
      owner.blocks.splice(toIdx, 0, moved);
      NT.store.saveNow();
      rerenderBlockEditor(scope);
    });
  }

  NT.blocks = {
    copyTextToClipboard,
    getBlockContainer,
    closeBlockSubmenu,
    closeBlockMenu,
    renderBlockActionsBody,
    openBlockSubmenu,
    openBlockMenu,
    renderNotionBlock,
    focusBlockEditable,
    highlightBlockById,
    insertNewBlockAfter,
    copyBlockLink,
    rerenderBlockEditor,
    bindBlockMenuPortals,
    bindNotionBlockEditor
  };
})(typeof window !== 'undefined' ? window : globalThis);
