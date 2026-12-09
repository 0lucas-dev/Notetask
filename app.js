(() => {
  'use strict';

  const STORAGE_KEY = 'notetask_v1';
  const LEGACY_STORAGE_KEY = 'planner_simple_v1';

  const TAG_COLORS = [
    { key: 'gray', label: 'Cinza', swatch: '#94A3B8', dark: { bg: 'rgba(148, 163, 184, 0.16)', fg: '#CBD5E1', border: 'rgba(148, 163, 184, 0.32)' }, light: { bg: 'rgba(100, 116, 139, 0.12)', fg: '#475569', border: 'rgba(100, 116, 139, 0.28)' } },
    { key: 'red', label: 'Vermelho', swatch: '#EF4444', dark: { bg: 'rgba(239, 68, 68, 0.16)', fg: '#F87171', border: 'rgba(239, 68, 68, 0.34)' }, light: { bg: 'rgba(220, 38, 38, 0.1)', fg: '#DC2626', border: 'rgba(220, 38, 38, 0.28)' } },
    { key: 'orange', label: 'Laranja', swatch: '#F97316', dark: { bg: 'rgba(249, 115, 22, 0.16)', fg: '#FB923C', border: 'rgba(249, 115, 22, 0.34)' }, light: { bg: 'rgba(234, 88, 12, 0.1)', fg: '#C2410C', border: 'rgba(234, 88, 12, 0.28)' } },
    { key: 'amber', label: 'Amarelo', swatch: '#EAB308', dark: { bg: 'rgba(234, 179, 8, 0.16)', fg: '#FACC15', border: 'rgba(234, 179, 8, 0.34)' }, light: { bg: 'rgba(202, 138, 4, 0.12)', fg: '#A16207', border: 'rgba(202, 138, 4, 0.28)' } },
    { key: 'green', label: 'Verde', swatch: '#10B981', dark: { bg: 'rgba(16, 185, 129, 0.16)', fg: '#34D399', border: 'rgba(16, 185, 129, 0.34)' }, light: { bg: 'rgba(5, 150, 105, 0.1)', fg: '#047857', border: 'rgba(5, 150, 105, 0.28)' } },
    { key: 'sky', label: 'Azul', swatch: '#0EA5E9', dark: { bg: 'rgba(14, 165, 233, 0.16)', fg: '#38BDF8', border: 'rgba(14, 165, 233, 0.34)' }, light: { bg: 'rgba(2, 132, 199, 0.1)', fg: '#0369A1', border: 'rgba(2, 132, 199, 0.28)' } },
    { key: 'indigo', label: 'Índigo', swatch: '#6366F1', dark: { bg: 'rgba(99, 102, 241, 0.18)', fg: '#818CF8', border: 'rgba(99, 102, 241, 0.35)' }, light: { bg: 'rgba(79, 70, 229, 0.1)', fg: '#4F46E5', border: 'rgba(79, 70, 229, 0.28)' } },
    { key: 'purple', label: 'Roxo', swatch: '#A855F7', dark: { bg: 'rgba(168, 85, 247, 0.16)', fg: '#C084FC', border: 'rgba(168, 85, 247, 0.34)' }, light: { bg: 'rgba(147, 51, 234, 0.1)', fg: '#7E22CE', border: 'rgba(147, 51, 234, 0.28)' } },
    { key: 'pink', label: 'Rosa', swatch: '#EC4899', dark: { bg: 'rgba(236, 72, 153, 0.16)', fg: '#F472B6', border: 'rgba(236, 72, 153, 0.34)' }, light: { bg: 'rgba(219, 39, 119, 0.1)', fg: '#BE185D', border: 'rgba(219, 39, 119, 0.28)' } }
  ];

  const RECURRENCES = {
    none: 'Não repetir',
    daily: 'Diária',
    weekdays: 'Dias úteis (seg–sex)',
    weekly: 'Semanal',
    weekly_mon: 'Toda segunda',
    weekly_tue: 'Toda terça',
    weekly_wed: 'Toda quarta',
    weekly_thu: 'Toda quinta',
    weekly_fri: 'Toda sexta',
    weekly_sat: 'Todo sábado',
    weekly_sun: 'Todo domingo',
    custom_days: 'Dias escolhidos',
    monthly: 'Mensal',
    yearly: 'Anual'
  };

  const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const WEEKDAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  const MONTH_NAMES = [
    'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
  ];

  const RECURRENCE_WEEKDAYS = {
    weekly_sun: 0,
    weekly_mon: 1,
    weekly_tue: 2,
    weekly_wed: 3,
    weekly_thu: 4,
    weekly_fri: 5,
    weekly_sat: 6
  };

  const VIEW_LABELS = {
    all: 'Todas',
    today: 'Hoje',
    completed: 'Concluídas'
  };

  const SUBTASK_FILTERS = {
    today: 'Do dia',
    pending: 'Pendentes',
    upcoming: 'Próximas',
    done: 'Concluídas',
    all: 'Todas'
  };

  // Date helpers
  function formatISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function todayISO() {
    return formatISO(new Date());
  }

  function offsetISO(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return formatISO(d);
  }

  function formatDateLabel(iso) {
    if (!iso) return '';
    if (iso === todayISO()) return 'Hoje';
    if (iso === offsetISO(1)) return 'Amanhã';
    const [, m, d] = iso.split('-').map(Number);
    const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    return `${d} ${months[m - 1]}`;
  }

  function parseISODate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function formatRepeatDaysLabel(days) {
    if (!Array.isArray(days) || days.length === 0) return '';
    const sorted = [...new Set(days.map(Number).filter(n => n >= 0 && n <= 6))].sort((a, b) => a - b);
    if (sorted.length === 7) return 'Todos os dias';
    if (sorted.join(',') === '1,2,3,4,5') return 'Seg–Sex';
    return sorted.map(d => WEEKDAY_SHORT[d]).join(', ');
  }

  function getRecurrenceLabel(item) {
    if (!item || !item.recurrence || item.recurrence === 'none') return '';
    if (item.recurrence === 'custom_days' && Array.isArray(item.repeatDays) && item.repeatDays.length > 0) {
      return formatRepeatDaysLabel(item.repeatDays);
    }
    return RECURRENCES[item.recurrence] || '';
  }

  function getDefaultDueDateForRecurrence(recurrence, repeatDays = []) {
    if (!recurrence || recurrence === 'none') return '';
    const d = parseISODate(todayISO());
    if (recurrence === 'custom_days' && Array.isArray(repeatDays) && repeatDays.length > 0) {
      const set = new Set(repeatDays.map(Number));
      for (let i = 0; i < 7; i++) {
        if (set.has(d.getDay())) return formatISO(d);
        d.setDate(d.getDate() + 1);
      }
      return todayISO();
    }
    if (Object.prototype.hasOwnProperty.call(RECURRENCE_WEEKDAYS, recurrence)) {
      const targetDay = RECURRENCE_WEEKDAYS[recurrence];
      const diff = (targetDay - d.getDay() + 7) % 7;
      d.setDate(d.getDate() + diff);
      return formatISO(d);
    }
    if (recurrence === 'weekdays') {
      while (d.getDay() === 0 || d.getDay() === 6) {
        d.setDate(d.getDate() + 1);
      }
      return formatISO(d);
    }
    return todayISO();
  }

  function applyRecurrenceDueDate(item, recurrence) {
    if (!recurrence || recurrence === 'none') return;
    if (recurrence === 'custom_days' && Array.isArray(item.repeatDays) && item.repeatDays.length > 0) {
      const set = new Set(item.repeatDays.map(Number));
      if (!item.dueDate || !set.has(parseISODate(item.dueDate).getDay())) {
        item.dueDate = getDefaultDueDateForRecurrence('custom_days', item.repeatDays);
      }
      return;
    }
    if (Object.prototype.hasOwnProperty.call(RECURRENCE_WEEKDAYS, recurrence)) {
      const targetDay = RECURRENCE_WEEKDAYS[recurrence];
      if (!item.dueDate || parseISODate(item.dueDate).getDay() !== targetDay) {
        item.dueDate = getDefaultDueDateForRecurrence(recurrence);
      }
      return;
    }
    if (!item.dueDate) {
      item.dueDate = getDefaultDueDateForRecurrence(recurrence);
    }
  }

  function getNextRecurrenceDate(dueDate, recurrence, repeatDays = []) {
    const today = todayISO();
    const baseISO = dueDate && dueDate > today ? dueDate : today;
    const base = parseISODate(baseISO);

    if (recurrence === 'daily') {
      base.setDate(base.getDate() + 1);
      return formatISO(base);
    }
    if (recurrence === 'custom_days' && Array.isArray(repeatDays) && repeatDays.length > 0) {
      const set = new Set(repeatDays.map(Number));
      for (let i = 0; i < 7; i++) {
        base.setDate(base.getDate() + 1);
        if (set.has(base.getDay())) return formatISO(base);
      }
      return formatISO(base);
    }
    if (recurrence === 'weekdays') {
      do {
        base.setDate(base.getDate() + 1);
      } while (base.getDay() === 0 || base.getDay() === 6);
      return formatISO(base);
    }
    if (Object.prototype.hasOwnProperty.call(RECURRENCE_WEEKDAYS, recurrence)) {
      const targetDay = RECURRENCE_WEEKDAYS[recurrence];
      do {
        base.setDate(base.getDate() + 1);
      } while (base.getDay() !== targetDay);
      return formatISO(base);
    }
    if (recurrence === 'weekly') {
      base.setDate(base.getDate() + 7);
      return formatISO(base);
    }
    if (recurrence === 'monthly') {
      const targetDay = base.getDate();
      const targetMonth = base.getMonth() + 1;
      const year = base.getFullYear() + Math.floor(targetMonth / 12);
      const month = targetMonth % 12;
      const maxDay = new Date(year, month + 1, 0).getDate();
      return formatISO(new Date(year, month, Math.min(targetDay, maxDay)));
    }
    if (recurrence === 'yearly') {
      const targetDay = base.getDate();
      const month = base.getMonth();
      const year = base.getFullYear() + 1;
      const maxDay = new Date(year, month + 1, 0).getDate();
      return formatISO(new Date(year, month, Math.min(targetDay, maxDay)));
    }
    return '';
  }

  let uidCounter = 0;
  function uid(prefix = 'id') {
    uidCounter = (uidCounter + 1) % 1679616;
    return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  }

  const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  function cleanISODate(value) {
    return typeof value === 'string' && ISO_DATE_RE.test(value) ? value : '';
  }

  function cleanTags(tags) {
    return Array.isArray(tags)
      ? tags.filter(t => t !== null && t !== undefined && String(t).trim()).map(t => String(t).trim())
      : [];
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Rich Notes Sanitizer & Table Paste Helpers
  const ALLOWED_TAGS = new Set([
    'P', 'BR', 'DIV', 'SPAN', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL',
    'CODE', 'PRE', 'BLOCKQUOTE', 'HR', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'A',
    'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD'
  ]);

  const DROP_CONTENT_TAGS = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'META', 'LINK', 'TITLE', 'HEAD', 'XML']);

  const FMT_COLORS = [
    { key: 'default', label: 'Padrão', fg: 'var(--text)', bg: 'transparent' },
    { key: 'gray', label: 'Cinza', fg: '#9B9A97', bg: 'rgba(155, 154, 151, 0.35)' },
    { key: 'red', label: 'Vermelho', fg: '#EB5757', bg: 'rgba(235, 87, 87, 0.35)' },
    { key: 'orange', label: 'Laranja', fg: '#FA9F42', bg: 'rgba(250, 159, 66, 0.35)' },
    { key: 'amber', label: 'Amarelo', fg: '#F5C451', bg: 'rgba(245, 196, 81, 0.35)' },
    { key: 'green', label: 'Verde', fg: '#4DAB9A', bg: 'rgba(77, 171, 154, 0.35)' },
    { key: 'sky', label: 'Azul', fg: '#529CCA', bg: 'rgba(82, 156, 202, 0.35)' },
    { key: 'purple', label: 'Roxo', fg: '#9A6DD7', bg: 'rgba(154, 109, 215, 0.35)' },
    { key: 'pink', label: 'Rosa', fg: '#E255A1', bg: 'rgba(226, 85, 161, 0.35)' }
  ];

  const VALID_FMT_COLOR_KEYS = new Set(['gray', 'red', 'orange', 'amber', 'green', 'sky', 'purple', 'pink']);

  function sanitizeNode(node, doc) {
    if (node.nodeType === Node.TEXT_NODE) {
      return doc.createTextNode(node.textContent || '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    const tag = node.tagName.toUpperCase();
    if (DROP_CONTENT_TAGS.has(tag)) return null;

    const children = [];
    for (const child of node.childNodes) {
      const cleanChild = sanitizeNode(child, doc);
      if (cleanChild) children.push(cleanChild);
    }

    if (!ALLOWED_TAGS.has(tag)) {
      const frag = doc.createDocumentFragment();
      children.forEach(c => frag.appendChild(c));
      return frag;
    }

    const elNode = doc.createElement(tag.toLowerCase());

    if (tag === 'A') {
      const href = (node.getAttribute('href') || '').trim();
      if (/^(https?:|mailto:)/i.test(href)) {
        elNode.setAttribute('href', href);
        elNode.setAttribute('target', '_blank');
        elNode.setAttribute('rel', 'noopener noreferrer');
      }
    } else if (tag === 'CODE') {
      if (node.classList?.contains('inline-code')) {
        elNode.classList.add('inline-code');
      }
    } else if (tag === 'SPAN') {
      const fg = node.getAttribute('data-fg') || '';
      const bg = node.getAttribute('data-bg') || '';
      if (VALID_FMT_COLOR_KEYS.has(fg)) elNode.setAttribute('data-fg', fg);
      if (VALID_FMT_COLOR_KEYS.has(bg)) elNode.setAttribute('data-bg', bg);
    } else if (tag === 'TD' || tag === 'TH') {
      const colspan = parseInt(node.getAttribute('colspan') || '', 10);
      const rowspan = parseInt(node.getAttribute('rowspan') || '', 10);
      if (colspan > 1 && colspan <= 50) elNode.setAttribute('colspan', String(colspan));
      if (rowspan > 1 && rowspan <= 50) elNode.setAttribute('rowspan', String(rowspan));
    }

    children.forEach(c => elNode.appendChild(c));
    return elNode;
  }

  function sanitizeRichHtml(rawHtml) {
    if (!rawHtml) return '';
    const parser = new DOMParser();
    const parsed = parser.parseFromString(rawHtml, 'text/html');
    const outDoc = document.implementation.createHTMLDocument('');
    const wrapper = outDoc.createElement('div');
    for (const child of parsed.body.childNodes) {
      const clean = sanitizeNode(child, outDoc);
      if (clean) wrapper.appendChild(clean);
    }
    return wrapper.innerHTML.trim();
  }

  function tsvToHtmlTable(text) {
    const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    const hasTabs = lines.some(line => line.includes('\t'));
    if (!hasTabs || lines.length === 0) return null;

    const rows = lines.map(line => line.split('\t'));
    const maxCols = Math.max(...rows.map(r => r.length));
    if (maxCols < 2) return null;

    const headerCells = rows[0].concat(Array(maxCols - rows[0].length).fill(''));
    const bodyRows = rows.slice(1).map(r => r.concat(Array(maxCols - r.length).fill('')));

    let html = '<table><thead><tr>';
    html += headerCells.map(c => `<th>${escapeHtml(c)}</th>`).join('');
    html += '</tr></thead>';
    if (bodyRows.length) {
      html += '<tbody>';
      html += bodyRows.map(r => `<tr>${r.map(c => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`).join('');
      html += '</tbody>';
    }
    html += '</table>';
    return html;
  }

  function formatStoredNotesHtml(notes) {
    if (!notes) return '';
    if (/<[a-z][\s\S]*>/i.test(notes)) {
      return sanitizeRichHtml(notes);
    }
    return escapeHtml(notes).replace(/\n/g, '<br>');
  }

  function readRichEditorHtml(editorEl) {
    if (!editorEl) return '';
    const text = (editorEl.textContent || '').trim();
    const hasTable = Boolean(editorEl.querySelector('table'));
    if (!text && !hasTable) return '';
    return sanitizeRichHtml(editorEl.innerHTML);
  }

  function insertHtmlAtSelection(html) {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    range.deleteContents();
    const temp = document.createElement('div');
    temp.innerHTML = html;
    const frag = document.createDocumentFragment();
    let lastNode = null;
    while (temp.firstChild) {
      lastNode = frag.appendChild(temp.firstChild);
    }
    range.insertNode(frag);
    if (lastNode) {
      const nextRange = document.createRange();
      nextRange.setStartAfter(lastNode);
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
    }
  }

  function handleRichPaste(e) {
    const editor = e.target.closest('.rich-notes');
    if (!editor) return;
    e.preventDefault();
    const dt = e.clipboardData;
    const rawHtml = dt?.getData('text/html') || '';
    const rawText = dt?.getData('text/plain') || '';

    let cleanHtml = '';
    if (rawHtml) {
      cleanHtml = sanitizeRichHtml(rawHtml);
    }
    if (!cleanHtml && rawText) {
      const tsvTable = tsvToHtmlTable(rawText);
      cleanHtml = tsvTable || escapeHtml(rawText).replace(/\r\n|\r|\n/g, '<br>');
    }
    if (cleanHtml) {
      insertHtmlAtSelection(cleanHtml);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function getTagColorKey(tag) {
    const lower = String(tag || '').trim().toLowerCase();
    const savedKey = state?.tagColors?.[lower];
    if (savedKey && TAG_COLORS.some(c => c.key === savedKey)) {
      return savedKey;
    }
    let hash = 0;
    for (let i = 0; i < lower.length; i++) {
      hash = (hash * 31 + lower.charCodeAt(i)) >>> 0;
    }
    return TAG_COLORS[hash % TAG_COLORS.length].key;
  }

  function getTagStyleAttr(tag) {
    const key = getTagColorKey(tag);
    const entry = TAG_COLORS.find(c => c.key === key) || TAG_COLORS[0];
    const c = state.theme === 'light' ? entry.light : entry.dark;
    return `--tag-bg:${c.bg};--tag-fg:${c.fg};--tag-border:${c.border}`;
  }

  function ensureTagColor(tag) {
    const lower = String(tag || '').trim().toLowerCase();
    if (!lower) return;
    if (!state.tagColors) state.tagColors = {};
    if (!state.tagColors[lower]) {
      const randomEntry = TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)];
      state.tagColors[lower] = randomEntry.key;
    }
  }

  function setTagColor(tag, colorKey) {
    const lower = String(tag || '').trim().toLowerCase();
    if (!lower) return;
    if (!state.tagColors) state.tagColors = {};
    state.tagColors[lower] = colorKey;
  }

  function renderTagColorPopover(tag, scope) {
    const current = getTagColorKey(tag);
    return `<div class="tag-color-popover" data-tag-popover>
      ${TAG_COLORS.map(c => `
        <button
          type="button"
          class="tag-swatch-btn ${current === c.key ? 'selected' : ''}"
          style="background:${c.swatch}"
          data-pick-tag-color="${c.key}"
          data-tag="${escapeHtml(tag)}"
          data-scope="${scope}"
          title="${c.label}"
          aria-label="Cor ${c.label}"
        ></button>
      `).join('')}
    </div>`;
  }

  function parseTagList(raw) {
    return String(raw || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }

  function addUniqueTags(targetArr, newTags) {
    newTags.forEach(tag => {
      const exists = targetArr.some(t => t.toLowerCase() === tag.toLowerCase());
      if (!exists) targetArr.push(tag);
    });
  }

  const BLOCK_TYPES_CATALOG = [
    { type: 'text', label: 'Texto', icon: 'T', turnable: true },
    { type: 'h1', label: 'Título 1', icon: 'H₁', turnable: true },
    { type: 'h2', label: 'Título 2', icon: 'H₂', turnable: true },
    { type: 'h3', label: 'Título 3', icon: 'H₃', turnable: true },
    { type: 'bullet', label: 'Lista com marcadores', icon: '•≡', turnable: true },
    { type: 'numbered', label: 'Lista numerada', icon: '1.', turnable: true },
    { type: 'todo', label: 'Lista de tarefas', icon: '☑', turnable: true },
    { type: 'toggle', label: 'Lista de alternantes', icon: '▸≡', turnable: true },
    { type: 'code', label: 'Código', icon: '&lt;/&gt;', turnable: true },
    { type: 'quote', label: 'Citação', icon: '“', turnable: true },
    { type: 'callout', label: 'Frase de destaque', icon: 'ⓘ', turnable: true },
    { type: 'copy', label: 'Para copiar', icon: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><rect x="5.5" y="5.5" width="8" height="8" rx="1.6" stroke="currentColor" stroke-width="1.35"/><path d="M10.5 5.5V3.8C10.5 3.1 9.9 2.5 9.2 2.5H3.8C3.1 2.5 2.5 3.1 2.5 3.8V9.2C2.5 9.9 3.1 10.5 3.8 10.5H5.5" stroke="currentColor" stroke-width="1.35"/></svg>', turnable: true },
    { type: 'toggle_h1', label: 'Título alternante 1', icon: '▸H₁', turnable: true },
    { type: 'toggle_h2', label: 'Título alternante 2', icon: '▸H₂', turnable: true },
    { type: 'toggle_h3', label: 'Título alternante 3', icon: '▸H₃', turnable: true },
    { type: 'table', label: 'Tabela', icon: '⊞', turnable: false },
    { type: 'divider', label: 'Divisória', icon: '—', turnable: false }
  ];

  const TOGGLE_BLOCK_TYPES = new Set(['toggle', 'toggle_h1', 'toggle_h2', 'toggle_h3']);

  function normalizeBlock(b) {
    const validTypes = new Set([
      'text', 'h1', 'h2', 'h3', 'bullet', 'numbered', 'todo',
      'toggle', 'toggle_h1', 'toggle_h2', 'toggle_h3',
      'code', 'quote', 'callout', 'copy', 'divider'
    ]);
    let type = b.type === 'heading' ? 'h2' : b.type;
    if (!validTypes.has(type)) type = 'text';
    return {
      id: b.id || uid('blk'),
      type,
      html: typeof b.html === 'string' ? b.html : '',
      bodyHtml: typeof b.bodyHtml === 'string' ? b.bodyHtml : '',
      textColor: VALID_FMT_COLOR_KEYS.has(b.textColor) ? b.textColor : '',
      bgColor: VALID_FMT_COLOR_KEYS.has(b.bgColor) ? b.bgColor : '',
      open: Boolean(b.open),
      done: Boolean(b.done),
      wrap: b.wrap !== false
    };
  }

  function buildBlocksFromLegacy(sub) {
    const blocks = [];
    if (Array.isArray(sub.checklist) && sub.checklist.length > 0) {
      sub.checklist.filter(isPlainObject).forEach(c => {
        blocks.push({
          id: uid('blk'),
          type: 'todo',
          html: escapeHtml(c.text || ''),
          done: Boolean(c.done)
        });
      });
    }
    if (sub.notes && String(sub.notes).trim()) {
      blocks.push({
        id: uid('blk'),
        type: 'text',
        html: formatStoredNotesHtml(sub.notes),
        done: false
      });
    }
    if (blocks.length === 0) {
      blocks.push({ id: uid('blk'), type: 'text', html: '', done: false });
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
      ? [...new Set(sub.scheduledDates.filter(d => ISO_DATE_RE.test(d)))].sort()
      : [];
    return {
      id: sub.id || uid('s'),
      title: String(sub.title ?? ''),
      notes: typeof sub.notes === 'string' ? sub.notes : '',
      done: Boolean(sub.done),
      dueDate: cleanISODate(sub.dueDate),
      recurrence: RECURRENCES[sub.recurrence] ? sub.recurrence : 'none',
      repeatDays,
      scheduledDates,
      tags: cleanTags(sub.tags),
      blocks
    };
  }

  // Initial state
  function createInitialState() {
    const defaultPageId = 'page_default';
    return {
      theme: 'dark',
      themeManual: false,
      sidebarHidden: false,
      subtaskFilter: 'today',
      tagColors: {},
      pages: [
        { id: defaultPageId, name: 'Geral' }
      ],
      activePageId: defaultPageId,
      tasks: [
        {
          id: uid('t'),
          pageId: defaultPageId,
          title: 'Gerência Camila',
          notes: '',
          dueDate: '',
          recurrence: 'none',
          tags: ['Gerência'],
          blocks: [{ id: uid('blk'), type: 'text', html: '', done: false }],
          done: false,
          subtasks: [
            { id: uid('s'), title: 'Alinhar demandas prioritárias da semana', done: false, dueDate: todayISO(), recurrence: 'weekly', tags: ['Reunião'] },
            { id: uid('s'), title: 'Enviar relatório de acompanhamento', done: false, dueDate: offsetISO(1), recurrence: 'weekly', tags: ['Relatório'] },
            { id: uid('s'), title: 'Revisar pendências anteriores', done: true, dueDate: todayISO(), recurrence: 'none', tags: [] }
          ],
          createdAt: Date.now() - 2000
        }
      ]
    };
  }

  function isPlainObject(v) {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  }

  // Keeps a copy of unreadable data so a later save() never silently destroys it.
  function backupCorruptedData(raw, reason) {
    console.error('Notetask: não foi possível carregar os dados salvos.', reason);
    if (!raw) return;
    try {
      localStorage.setItem(`${STORAGE_KEY}_backup_${Date.now()}`, raw);
    } catch { /* ignore */ }
  }

  function loadState() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.tasks)) {
        backupCorruptedData(raw, 'formato inválido');
        return createInitialState();
      }
      const rawPages = Array.isArray(parsed.pages) ? parsed.pages.filter(isPlainObject) : [];
      const pages = rawPages.length > 0
        ? rawPages.map(p => ({ id: p.id || uid('page'), name: String(p.name ?? '').trim() || 'Sem título' }))
        : [{ id: 'page_default', name: 'Geral' }];
      const fallbackPageId = pages[0].id;
      const activePageId = pages.some(p => p.id === parsed.activePageId) ? parsed.activePageId : fallbackPageId;

      return {
        theme: parsed.themeManual ? (parsed.theme === 'light' ? 'light' : 'dark') : 'dark',
        themeManual: Boolean(parsed.themeManual),
        sidebarHidden: Boolean(parsed.sidebarHidden),
        subtaskFilter: SUBTASK_FILTERS[parsed.subtaskFilter] ? parsed.subtaskFilter : 'today',
        tagColors: parsed.tagColors && typeof parsed.tagColors === 'object' ? parsed.tagColors : {},
        pages,
        activePageId,
        tasks: parsed.tasks.filter(isPlainObject).map(t => {
          const blocks = Array.isArray(t.blocks) ? t.blocks.filter(isPlainObject) : [];
          return {
            ...t,
            id: t.id || uid('t'),
            pageId: pages.some(p => p.id === t.pageId) ? t.pageId : fallbackPageId,
            title: String(t.title ?? ''),
            notes: typeof t.notes === 'string' ? t.notes : '',
            dueDate: cleanISODate(t.dueDate),
            done: Boolean(t.done),
            createdAt: Number(t.createdAt) || 0,
            recurrence: RECURRENCES[t.recurrence] ? t.recurrence : 'none',
            tags: cleanTags(t.tags),
            blocks: blocks.length > 0
              ? blocks.map(normalizeBlock)
              : [{ id: uid('blk'), type: 'text', html: '', done: false }],
            subtasks: Array.isArray(t.subtasks) ? t.subtasks.filter(isPlainObject).map(normalizeSubtask) : []
          };
        })
      };
    } catch (err) {
      backupCorruptedData(raw, err);
      return createInitialState();
    }
  }

  function syncTaskCompletionFromSubtasks(task) {
    const subs = task.subtasks || [];
    if (subs.length === 0) return;

    const todaySubs = subs.filter(isSubtaskForToday);
    if (todaySubs.length > 0) {
      task.done = todaySubs.every(s => s.done);
    } else {
      task.done = subs.every(s => s.done);
    }
  }

  let state = loadState();
  state.tasks.forEach(syncTaskCompletionFromSubtasks);

  const ui = {
    view: 'all', // all | today | completed (inside active page)
    search: '',
    openTaskId: null,
    openSubId: null,
    editingSubId: null,
    renamingPageId: null,
    blockMenu: null, // { scope: 'task' | 'drawer', blockId, mode: 'add' | 'actions' }
    focusedBlockKey: null,
    tagColorPicker: null, // { scope: 'task' | 'drawer', tag: string }
    addingDrawerTag: false,
    newTaskDue: '',
    newSubDue: '',
    newSubDates: [],
    newSubRepeatDays: [],
    calendar: null, // { target, year, month, mode: 'single' | 'multi', anchorEl }
    pendingConfirm: null
  };

  let saveErrorShown = false;
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      saveErrorShown = false;
    } catch (err) {
      console.error('Notetask: falha ao salvar.', err);
      if (!saveErrorShown) {
        saveErrorShown = true;
        showToast('Não foi possível salvar: armazenamento do navegador cheio ou indisponível.');
      }
    }
  }

  // DOM
  const el = {
    layout: document.querySelector('.layout'),
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),
    btnHideSidebar: document.getElementById('btnHideSidebar'),
    navPages: document.getElementById('navPages'),
    btnAddPage: document.getElementById('btnAddPage'),
    btnAddPageBottom: document.getElementById('btnAddPageBottom'),
    newPageForm: document.getElementById('newPageForm'),
    newPageInput: document.getElementById('newPageInput'),
    btnToggleTheme: document.getElementById('btnToggleTheme'),
    themeLabel: document.getElementById('themeLabel'),

    listView: document.getElementById('listView'),
    taskPageView: document.getElementById('taskPageView'),

    viewTitleInput: document.getElementById('viewTitleInput'),
    pageViewTabs: document.getElementById('pageViewTabs'),
    searchInput: document.getElementById('searchInput'),

    addTaskForm: document.getElementById('addTaskForm'),
    newTaskTitle: document.getElementById('newTaskTitle'),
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

  // Helpers
  function getActivePage() {
    let page = state.pages.find(p => p.id === state.activePageId);
    if (!page) {
      if (!state.pages.length) {
        state.pages.push({ id: 'page_default', name: 'Geral' });
      }
      page = state.pages[0];
      state.activePageId = page.id;
    }
    return page;
  }

  function getPageById(id) {
    return state.pages.find(p => p.id === id) || getActivePage();
  }

  function getPageTasks(pageId) {
    return state.tasks.filter(t => t.pageId === pageId);
  }

  function getTask(id) {
    return state.tasks.find(t => t.id === id) || null;
  }

  function isDateTodayOrOverdue(iso, done) {
    if (!iso) return false;
    return iso === todayISO() || (iso < todayISO() && !done);
  }

  function isTodayTask(t) {
    if (isDateTodayOrOverdue(t.dueDate, t.done)) return true;
    return t.subtasks.some(s => isDateTodayOrOverdue(s.dueDate, s.done));
  }

  function getVisibleTasks() {
    const activePage = getActivePage();
    let list = getPageTasks(activePage.id);

    if (ui.view === 'today') {
      list = list.filter(isTodayTask);
    } else if (ui.view === 'completed') {
      list = list.filter(t => t.done);
    }

    if (ui.search.trim()) {
      const q = ui.search.trim().toLowerCase();
      list = list.filter(t =>
        t.title.toLowerCase().includes(q) ||
        (t.notes || '').toLowerCase().includes(q) ||
        (t.tags || []).some(tag => tag.toLowerCase().includes(q)) ||
        t.subtasks.some(s =>
          s.title.toLowerCase().includes(q) ||
          (s.tags || []).some(tag => tag.toLowerCase().includes(q))
        )
      );
    }

    list.sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return b.createdAt - a.createdAt;
    });

    return list;
  }

  function showToast(text, undoFn = null) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>${escapeHtml(text)}</span>`;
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
    el.toastWrap.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  function recurrenceOptionsHtml(selected) {
    const opt = key => `<option value="${key}" ${selected === key ? 'selected' : ''}>${escapeHtml(RECURRENCES[key])}</option>`;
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

  // Domain Actions
  function toggleTaskDone(task) {
    const willComplete = !task.done;
    const prevRecurrence = task.recurrence || 'none';
    task.done = willComplete;

    if (willComplete && prevRecurrence !== 'none') {
      const nextDue = getNextRecurrenceDate(task.dueDate, prevRecurrence);
      const nextTask = {
        id: uid('t'),
        pageId: task.pageId || getActivePage().id,
        title: task.title,
        notes: task.notes || '',
        dueDate: nextDue,
        recurrence: prevRecurrence,
        tags: [...(task.tags || [])],
        blocks: (task.blocks || []).map(b => ({ ...b, id: uid('blk'), done: false })),
        done: false,
        subtasks: task.subtasks.map(s => ({ ...s, id: uid('s'), tags: [...(s.tags || [])], blocks: (s.blocks || []).map(b => ({ ...b, id: uid('blk'), done: false })), done: false })),
        createdAt: Date.now()
      };
      task.recurrence = 'none';
      state.tasks.unshift(nextTask);
      save();
      renderAll();
      showToast(`Próxima ocorrência agendada para ${formatDateLabel(nextDue)}`, () => {
        state.tasks = state.tasks.filter(t => t.id !== nextTask.id);
        task.done = false;
        task.recurrence = prevRecurrence;
        save();
        renderAll();
      });
      return;
    }

    save();
    renderAll();
  }

  function deleteTaskById(taskId) {
    const idx = state.tasks.findIndex(t => t.id === taskId);
    if (idx === -1) return;
    const [removed] = state.tasks.splice(idx, 1);
    if (ui.openTaskId === taskId) {
      ui.openTaskId = null;
    }
    save();
    renderAll();
    showToast('Tarefa excluída', () => {
      state.tasks.splice(Math.min(idx, state.tasks.length), 0, removed);
      save();
      renderAll();
    });
  }

  function getTrashIcon(size = 14) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M2.75 4.25H13.25" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M5.75 4.25V3C5.75 2.59 6.09 2.25 6.5 2.25H9.5C9.91 2.25 10.25 2.59 10.25 3V4.25" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M4.25 4.25L4.9 12.6C4.95 13.11 5.38 13.5 5.9 13.5H10.1C10.62 13.5 11.05 13.11 11.1 12.6L11.75 4.25" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M6.75 7V10.75M9.25 7V10.75" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>
    </svg>`;
  }

  function getEditIcon(size = 14) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M11.3 2.5L13.5 4.7L5.4 12.8H3.2V10.6L11.3 2.5Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>
    </svg>`;
  }

  function openTaskPage(taskId) {
    ui.openTaskId = taskId;
    ui.openSubId = null;
    ui.editingSubId = null;
    closeBlockMenu();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function closeTaskPage() {
    ui.openTaskId = null;
    ui.openSubId = null;
    ui.editingSubId = null;
    closeAddSubModal();
    closeBlockMenu();
    closeCalendar();
    renderAll();
  }

  function openSubPage(subId) {
    ui.openSubId = subId;
    ui.editingSubId = null;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function closeSubPage() {
    ui.openSubId = null;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function toggleSubtaskDone(task, sub) {
    const willComplete = !sub.done;
    const prevRec = sub.recurrence || 'none';
    const prevRepeatDays = [...(sub.repeatDays || [])];
    const prevScheduled = [...(sub.scheduledDates || [])];
    sub.done = willComplete;

    if (willComplete && prevRec !== 'none') {
      const nextDue = getNextRecurrenceDate(sub.dueDate, prevRec, prevRepeatDays);
      const nextSub = {
        id: uid('s'),
        title: sub.title,
        notes: sub.notes || '',
        done: false,
        dueDate: nextDue,
        recurrence: prevRec,
        repeatDays: prevRepeatDays,
        scheduledDates: [],
        tags: [...(sub.tags || [])],
        blocks: (sub.blocks || []).map(b => ({ ...b, id: uid('blk'), done: false }))
      };
      sub.recurrence = 'none';
      sub.repeatDays = [];
      task.subtasks.unshift(nextSub);
      syncTaskCompletionFromSubtasks(task);
      save();
      renderAll();
      showToast(`Subtarefa recorrente agendada para ${formatDateLabel(nextDue)}`, () => {
        task.subtasks = task.subtasks.filter(s => s.id !== nextSub.id);
        sub.done = false;
        sub.recurrence = prevRec;
        sub.repeatDays = prevRepeatDays;
        syncTaskCompletionFromSubtasks(task);
        save();
        renderAll();
      });
      return;
    }

    if (willComplete && prevScheduled.length > 0) {
      const [nextDue, ...restDates] = prevScheduled;
      const nextSub = {
        id: uid('s'),
        title: sub.title,
        notes: sub.notes || '',
        done: false,
        dueDate: nextDue,
        recurrence: 'none',
        repeatDays: [],
        scheduledDates: restDates,
        tags: [...(sub.tags || [])],
        blocks: (sub.blocks || []).map(b => ({ ...b, id: uid('blk'), done: false }))
      };
      sub.scheduledDates = [];
      task.subtasks.unshift(nextSub);
      syncTaskCompletionFromSubtasks(task);
      save();
      renderAll();
      showToast(`Próximo dia agendado: ${formatDateLabel(nextDue)}`, () => {
        task.subtasks = task.subtasks.filter(s => s.id !== nextSub.id);
        sub.done = false;
        sub.scheduledDates = prevScheduled;
        syncTaskCompletionFromSubtasks(task);
        save();
        renderAll();
      });
      return;
    }

    syncTaskCompletionFromSubtasks(task);
    save();
    renderAll();
  }

  function openSubDrawer(subId) {
    ui.editingSubId = subId;
    ui.focusedBlockKey = null;
    ui.addingDrawerTag = false;
    closeBlockMenu();
    renderSubDrawer();
    el.subDrawer.querySelector('[data-drawer-edit="title"]')?.focus();
  }

  function closeSubDrawer() {
    ui.editingSubId = null;
    ui.focusedBlockKey = null;
    ui.addingDrawerTag = false;
    closeBlockMenu();
    closeCalendar();
    renderSubDrawer();
  }

  function openAddSubModal() {
    if (!getTask(ui.openTaskId)) return;
    closeBlockMenu();
    closeCalendar();
    ui.newSubDue = '';
    ui.newSubDates = [];
    ui.newSubRepeatDays = [];
    el.pageNewSubTitle.value = '';
    el.pageNewSubTags.value = '';
    el.pageNewSubRecurrence.innerHTML = recurrenceOptionsHtml('none');
    el.pageNewSubRecurrence.value = 'none';
    el.pageNewSubDueBtn.classList.remove('has-value');
    const dueSpan = el.pageNewSubDueBtn.querySelector('span');
    if (dueSpan) dueSpan.textContent = 'Escolher dias';
    el.addSubModalOverlay.hidden = false;
    setTimeout(() => el.pageNewSubTitle.focus(), 10);
  }

  function closeAddSubModal() {
    if (ui.calendar?.target === 'new-sub') {
      closeCalendar();
    }
    ui.newSubDue = '';
    ui.newSubDates = [];
    ui.newSubRepeatDays = [];
    el.addSubModalOverlay.hidden = true;
  }

  function openConfirmModal(title, message, onConfirm) {
    ui.pendingConfirm = onConfirm;
    el.confirmModalTitle.textContent = title;
    el.confirmModalText.textContent = message;
    el.confirmModalOverlay.hidden = false;
    setTimeout(() => el.btnConfirmOk.focus(), 10);
  }

  function closeConfirmModal() {
    ui.pendingConfirm = null;
    el.confirmModalOverlay.hidden = true;
  }

  // Rendering
  function renderTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    el.themeLabel.textContent = state.theme === 'dark' ? 'Modo claro' : 'Modo escuro';
  }

  function renderSidebarVisibility() {
    el.layout.classList.toggle('sidebar-collapsed', Boolean(state.sidebarHidden));
  }

  function getPageDocIcon() {
    return `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 2.5H9.6L12.5 5.4V13C12.5 13.41 12.16 13.75 11.75 13.75H4.25C3.84 13.75 3.5 13.41 3.5 13V3.25C3.5 2.84 3.84 2.5 4.25 2.5H4Z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M9.5 2.5V5.5H12.5" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M5.75 8.25H10.25M5.75 10.75H8.75" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>
    </svg>`;
  }

  function renderSidebar() {
    const activePage = getActivePage();

    el.navPages.innerHTML = state.pages.map(page => {
      const pendingCount = state.tasks.filter(t => t.pageId === page.id && !t.done).length;
      const isActive = activePage.id === page.id;

      if (ui.renamingPageId === page.id) {
        return `<li class="page-nav-item" data-page-id="${escapeHtml(page.id)}">
          <input type="text" class="page-rename-input" data-rename-page-input value="${escapeHtml(page.name)}" maxlength="36" aria-label="Renomear página">
        </li>`;
      }

      return `<li class="page-nav-item" data-page-id="${escapeHtml(page.id)}">
        <button type="button" class="nav-btn ${isActive ? 'active' : ''}" data-open-page="${escapeHtml(page.id)}">
          <span class="page-nav-left">
            <span class="page-nav-icon">${getPageDocIcon()}</span>
            <span class="page-nav-name">${escapeHtml(page.name)}</span>
          </span>
          <span class="count">${pendingCount}</span>
        </button>
        <div class="page-nav-actions">
          <button type="button" class="page-nav-act-btn" data-rename-page="${escapeHtml(page.id)}" title="Renomear página" aria-label="Renomear página">${getEditIcon(12)}</button>
          <button type="button" class="page-nav-act-btn danger" data-delete-page="${escapeHtml(page.id)}" title="Excluir página" aria-label="Excluir página">${getTrashIcon(12)}</button>
        </div>
      </li>`;
    }).join('');
  }

  function getCalendarIcon() {
    return `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="3" width="12" height="11" rx="2" stroke="currentColor" stroke-width="1.4"/>
      <path d="M2 6.5H14M5.5 1.75V4M10.5 1.75V4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
    </svg>`;
  }

  function formatDateTriggerText(dueDate, scheduledDates = [], repeatDays = [], placeholder = 'Prazo') {
    const allDates = [...new Set([dueDate, ...(scheduledDates || [])].filter(Boolean))].sort();
    if (repeatDays && repeatDays.length > 0) {
      const wdText = formatRepeatDaysLabel(repeatDays);
      return allDates.length > 0 ? `${formatDateLabel(allDates[0])} · ${wdText}` : wdText;
    }
    if (allDates.length > 1) {
      return `${formatDateLabel(allDates[0])} (+${allDates.length - 1} ${allDates.length - 1 === 1 ? 'dia' : 'dias'})`;
    }
    if (allDates.length === 1) {
      return formatDateLabel(allDates[0]);
    }
    return placeholder;
  }

  function renderHeader() {
    const activePage = getActivePage();
    if (document.activeElement !== el.viewTitleInput) {
      el.viewTitleInput.value = activePage.name;
    }

    el.newTaskDueLabel.textContent = ui.newTaskDue ? formatDateLabel(ui.newTaskDue) : 'Prazo';
    el.newTaskDueBtn.classList.toggle('has-value', Boolean(ui.newTaskDue));

    const pageTasks = getPageTasks(activePage.id);
    document.getElementById('tab-count-all').textContent = pageTasks.filter(t => !t.done).length;
    document.getElementById('tab-count-completed').textContent = pageTasks.filter(t => t.done).length;

    el.pageViewTabs.querySelectorAll('.view-tab').forEach(btn => {
      btn.classList.toggle('active', ui.view === btn.dataset.view);
    });
  }

  function renderTaskCard(task) {
    const activeFilter = state.subtaskFilter || 'today';
    const cardSubs = filterSubtasks(task.subtasks, activeFilter);
    const totalSub = cardSubs.length;
    const doneSub = cardSubs.filter(s => s.done).length;
    const overdue = Boolean(task.dueDate && task.dueDate < todayISO() && !task.done);

    const metaParts = [];
    if (task.dueDate) {
      metaParts.push(`<span class="meta-tag ${overdue ? 'overdue' : ''}">${escapeHtml(formatDateLabel(task.dueDate))}</span>`);
    }
    if (task.recurrence && task.recurrence !== 'none') {
      metaParts.push(`<span class="meta-tag recurrence" title="Recorrência: ${escapeHtml(RECURRENCES[task.recurrence])}">
        <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M12.5 5.5A5 5 0 0 0 4.2 4.2M3.5 10.5A5 5 0 0 0 11.8 11.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M12.8 3V5.8H10M3.2 13V10.2H6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        ${escapeHtml(RECURRENCES[task.recurrence])}
      </span>`);
    }
    if (totalSub > 0) {
      metaParts.push(`<span class="meta-tag">${doneSub}/${totalSub} subtarefas</span>`);
    }
    (task.tags || []).forEach(tag => {
      metaParts.push(`<span class="tag-pill" style="${getTagStyleAttr(tag)}">${escapeHtml(tag)}</span>`);
    });

    return `<article class="task-card ${task.done ? 'done' : ''}" data-task-id="${escapeHtml(task.id)}">
      <div class="task-summary" data-action="open-page">
        <button type="button" class="check-btn" data-action="toggle-done" aria-label="Concluir tarefa">
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 6.2L4.9 8.6L9.6 3.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>

        <div class="task-main-info">
          <div class="task-title">${escapeHtml(task.title)}</div>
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
    const overdue = Boolean(sub.dueDate && sub.dueDate < todayISO() && !sub.done);
    const tagsHtml = (sub.tags || []).map(tag => `
      <span class="tag-pill" style="${getTagStyleAttr(tag)}">${escapeHtml(tag)}</span>
    `).join('');

    const extraDatesCount = (sub.scheduledDates || []).length;
    const dateLabel = sub.dueDate
      ? `${formatDateLabel(sub.dueDate)}${extraDatesCount > 0 ? ` (+${extraDatesCount})` : ''}`
      : '';
    const dateHtml = dateLabel
      ? `<span class="sub-meta-chip ${overdue ? 'overdue' : ''}" title="${extraDatesCount > 0 ? `Datas: ${[sub.dueDate, ...sub.scheduledDates].map(formatDateLabel).join(', ')}` : ''}">${escapeHtml(dateLabel)}</span>`
      : '';

    const recLabel = getRecurrenceLabel(sub);
    const recHtml = recLabel
      ? `<span class="sub-meta-chip" title="Recorrência: ${escapeHtml(recLabel)}">
          <svg width="11" height="11" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M12.5 5.5A5 5 0 0 0 4.2 4.2M3.5 10.5A5 5 0 0 0 11.8 11.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <path d="M12.8 3V5.8H10M3.2 13V10.2H6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          ${escapeHtml(recLabel)}
        </span>`
      : '';

    const todoBlocks = (sub.blocks || []).filter(b => b.type === 'todo');
    const checklistTotal = todoBlocks.length;
    const checklistDone = todoBlocks.filter(b => b.done).length;
    const checklistHtml = checklistTotal > 0
      ? `<span class="sub-meta-chip">${checklistDone}/${checklistTotal} passos</span>`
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

    return `<li class="subtask-row ${sub.done ? 'done' : ''}" data-sub-id="${escapeHtml(sub.id)}">
      <button type="button" class="sub-check" data-action="toggle-sub" aria-label="Concluir subtarefa">
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
          <path d="M2.5 6.2L4.9 8.6L9.6 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>

      <span class="sub-text" data-action="open-sub-drawer" title="Abrir detalhes da subtarefa">${escapeHtml(sub.title)}</span>

      <div class="sub-controls">
        ${notesIcon}
        ${checklistHtml}
        ${tagsHtml ? `<div class="sub-tags-wrap">${tagsHtml}</div>` : ''}
        ${dateHtml}
        ${recHtml}

        <div class="sub-row-actions">
          <button type="button" class="sub-edit-btn" data-action="open-sub-drawer" title="Edição rápida" aria-label="Edição rápida">${getEditIcon(14)}</button>
          <button type="button" class="sub-del" data-action="ask-del-sub" title="Excluir subtarefa" aria-label="Excluir subtarefa">${getTrashIcon(14)}</button>
        </div>
      </div>
    </li>`;
  }

  function closeBlockSubmenu() {
    if (ui.blockMenu) ui.blockMenu.submenu = null;
    el.blockSubmenuPortal.hidden = true;
    el.blockSubmenuPortal.innerHTML = '';
    el.blockMenuPortal.querySelectorAll('.block-menu-item.submenu-active').forEach(n => n.classList.remove('submenu-active'));
  }

  function closeBlockMenu() {
    closeBlockSubmenu();
    ui.blockMenu = null;
    el.blockMenuPortal.hidden = true;
    el.blockMenuPortal.innerHTML = '';
    document.querySelectorAll('.notion-block.menu-open').forEach(n => n.classList.remove('menu-open'));
  }

  const CHEVRON_RIGHT_SVG = `<span class="block-menu-chevron" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M4.5 2.5L8 6L4.5 9.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;

  function getBlockMenuSvg(kind) {
    if (kind === 'turn') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 5.5H12.5M12.5 5.5L10 3M12.5 5.5L10 8M13 10.5H3.5M3.5 10.5L6 8M3.5 10.5L6 13" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    if (kind === 'color') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="2.5" y="2.5" width="9.5" height="4" rx="1.2" stroke="currentColor" stroke-width="1.35"/><path d="M12 4.5H13.2C13.6 4.5 14 4.9 14 5.3V7.2C14 7.8 13.6 8.2 13 8.4L8.5 9.6C8.2 9.7 8 10 8 10.3V11.2" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/><rect x="6.8" y="11" width="2.4" height="3.2" rx="1" stroke="currentColor" stroke-width="1.25"/></svg>`;
    }
    if (kind === 'link') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M6.7 9.3L9.3 6.7M6 11.4L4.8 12.6C3.7 13.7 1.9 13.7 0.8 12.6C-0.3 11.5 -0.3 9.7 0.8 8.6L2.4 7M10 4.6L11.2 3.4C12.3 2.3 14.1 2.3 15.2 3.4C16.3 4.5 16.3 6.3 15.2 7.4L13.6 9" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/></svg>`;
    }
    if (kind === 'duplicate') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="5.5" y="5.5" width="8" height="8" rx="1.6" stroke="currentColor" stroke-width="1.35"/><path d="M10.5 5.5V3.8C10.5 3.1 9.9 2.5 9.2 2.5H3.8C3.1 2.5 2.5 3.1 2.5 3.8V9.2C2.5 9.9 3.1 10.5 3.8 10.5H5.5" stroke="currentColor" stroke-width="1.35"/></svg>`;
    }
    if (kind === 'move') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M3 12.5C3 8.8 5.2 6.5 9.2 6.5H13M13 6.5L10.2 3.7M13 6.5L10.2 9.3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    if (kind === 'wrap') {
      return `<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M2.5 4H13.5M2.5 8H11C12.38 8 13.5 9.12 13.5 10.5C13.5 11.88 12.38 13 11 13H8.5M8.5 13L10.25 11.25M8.5 13L10.25 14.75M2.5 12H5.5" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    }
    return '';
  }

  function renderBlockActionsBody(block, query = '') {
    const q = query.trim().toLowerCase();
    const typeInfo = BLOCK_TYPES_CATALOG.find(item => item.type === block.type);
    const typeLabel = typeInfo ? typeInfo.label : 'Texto';
    const isWrapped = block.wrap !== false;
    const canWrap = block.type !== 'divider';

    if (!q) {
      return `
        <div class="block-menu-type-title">${escapeHtml(typeLabel)}</div>
        <button type="button" class="block-menu-item" data-block-submenu="turn-into">
          <span class="block-menu-icon">${getBlockMenuSvg('turn')}</span>
          <span class="block-menu-item-label">Transformar em</span>
          ${CHEVRON_RIGHT_SVG}
        </button>
        <button type="button" class="block-menu-item" data-block-submenu="color">
          <span class="block-menu-icon">${getBlockMenuSvg('color')}</span>
          <span class="block-menu-item-label">Cor</span>
          ${CHEVRON_RIGHT_SVG}
        </button>
        ${canWrap ? `<button type="button" class="block-menu-item" data-block-cmd="toggle-wrap" aria-pressed="${isWrapped}">
          <span class="block-menu-icon">${getBlockMenuSvg('wrap')}</span>
          <span class="block-menu-item-label">Quebra linha</span>
          <span class="block-menu-toggle ${isWrapped ? 'is-on' : ''}" aria-hidden="true"></span>
        </button>` : ''}
        <div class="block-menu-sep"></div>
        <button type="button" class="block-menu-item" data-block-cmd="copy-link">
          <span class="block-menu-icon">${getBlockMenuSvg('link')}</span>
          <span class="block-menu-item-label">Link para o bloco</span>
          <span class="block-menu-shortcut">Alt+⇧+L</span>
        </button>
        <button type="button" class="block-menu-item" data-block-cmd="duplicate">
          <span class="block-menu-icon">${getBlockMenuSvg('duplicate')}</span>
          <span class="block-menu-item-label">Duplicar</span>
          <span class="block-menu-shortcut">Ctrl+D</span>
        </button>
        <button type="button" class="block-menu-item" data-block-submenu="move">
          <span class="block-menu-icon">${getBlockMenuSvg('move')}</span>
          <span class="block-menu-item-label">Mover para</span>
          <span class="block-menu-shortcut">Ctrl+⇧+P</span>
        </button>
        <button type="button" class="block-menu-item danger" data-block-cmd="delete">
          <span class="block-menu-icon">${getTrashIcon(14)}</span>
          <span class="block-menu-item-label">Excluir</span>
          <span class="block-menu-shortcut">Del</span>
        </button>
      `;
    }

    const actions = [
      ...(canWrap ? [{ label: 'Quebra linha', toggle: isWrapped, icon: getBlockMenuSvg('wrap'), attrs: 'data-block-cmd="toggle-wrap"' }] : []),
      { label: 'Link para o bloco', shortcut: 'Alt+⇧+L', icon: getBlockMenuSvg('link'), attrs: 'data-block-cmd="copy-link"' },
      { label: 'Duplicar', shortcut: 'Ctrl+D', icon: getBlockMenuSvg('duplicate'), attrs: 'data-block-cmd="duplicate"' },
      { label: 'Subir bloco', shortcut: '', icon: '↑', attrs: 'data-block-cmd="move-up"' },
      { label: 'Descer bloco', shortcut: '', icon: '↓', attrs: 'data-block-cmd="move-down"' },
      { label: 'Excluir', shortcut: 'Del', icon: getTrashIcon(14), attrs: 'data-block-cmd="delete"', danger: true }
    ].filter(a => a.label.toLowerCase().includes(q));

    const turnMatches = BLOCK_TYPES_CATALOG.filter(item => item.turnable && item.label.toLowerCase().includes(q));
    const colorMatches = FMT_COLORS.filter(c => c.label.toLowerCase().includes(q));

    let html = '';
    if (actions.length) {
      html += `<div class="block-menu-label">Ações</div>`;
      html += actions.map(a => `
        <button type="button" class="block-menu-item ${a.danger ? 'danger' : ''}" ${a.attrs}>
          <span class="block-menu-icon">${a.icon}</span>
          <span class="block-menu-item-label">${escapeHtml(a.label)}</span>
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
          <span class="block-menu-item-label">${escapeHtml(item.label)}</span>
          ${isCurrent ? '<span class="block-menu-check">✓</span>' : ''}
        </button>`;
      }).join('');
    }
    if (colorMatches.length) {
      html += `<div class="block-menu-label">Cor do texto</div>`;
      html += colorMatches.map(c => `
        <button type="button" class="block-menu-item" data-block-cmd="set-fg" data-color="${c.key}">
          <span class="block-color-badge" style="color:${c.fg};">A</span>
          <span class="block-menu-item-label">${escapeHtml(c.label)}</span>
        </button>
      `).join('');
    }
    return html || `<div class="block-menu-empty">Nenhuma ação encontrada</div>`;
  }

  function openBlockSubmenu(kind, triggerEl) {
    if (!ui.blockMenu) return;
    const { scope, blockId } = ui.blockMenu;
    const ctx = getBlockContainer(scope);
    const block = ctx?.owner.blocks.find(b => b.id === blockId);
    if (!block) return;

    ui.blockMenu.submenu = kind;
    el.blockMenuPortal.querySelectorAll('.block-menu-item.submenu-active').forEach(n => n.classList.remove('submenu-active'));
    triggerEl?.classList.add('submenu-active');

    let html = '';
    if (kind === 'turn-into') {
      const turnItems = BLOCK_TYPES_CATALOG.filter(item => item.turnable);
      html = `
        <div class="block-menu-label">Transformar em</div>
        ${turnItems.map(item => {
          const isCurrent = block.type === item.type;
          return `<button type="button" class="block-menu-item ${isCurrent ? 'active' : ''}" data-block-cmd="turn-into" data-type="${item.type}">
            <span class="block-menu-icon">${item.icon}</span>
            <span class="block-menu-item-label">${escapeHtml(item.label)}</span>
            ${isCurrent ? '<span class="block-menu-check">✓</span>' : ''}
          </button>`;
        }).join('')}
      `;
    } else if (kind === 'color') {
      const curFg = block.textColor || 'default';
      const curBg = block.bgColor || 'default';
      html = `
        <div class="block-menu-label">Cor do texto</div>
        ${FMT_COLORS.map(c => `
          <button type="button" class="block-menu-item ${curFg === c.key ? 'active' : ''}" data-block-cmd="set-fg" data-color="${c.key}">
            <span class="block-color-badge" style="color:${c.fg};">A</span>
            <span class="block-menu-item-label">${escapeHtml(c.label)}</span>
            ${curFg === c.key ? '<span class="block-menu-check">✓</span>' : ''}
          </button>
        `).join('')}
        <div class="block-menu-sep"></div>
        <div class="block-menu-label">Cor de fundo</div>
        ${FMT_COLORS.map(c => `
          <button type="button" class="block-menu-item ${curBg === c.key ? 'active' : ''}" data-block-cmd="set-bg" data-color="${c.key}">
            <span class="block-color-badge" style="background:${c.key === 'default' ? 'transparent' : c.bg};color:var(--text);">A</span>
            <span class="block-menu-item-label">${escapeHtml(c.label)}</span>
            ${curBg === c.key ? '<span class="block-menu-check">✓</span>' : ''}
          </button>
        `).join('')}
      `;
    } else if (kind === 'move') {
      const idx = ctx.owner.blocks.findIndex(b => b.id === blockId);
      const canUp = idx > 0;
      const canDown = idx >= 0 && idx < ctx.owner.blocks.length - 1;
      const task = getTask(ui.openTaskId);
      const targets = [];
      if (task) {
        if (scope !== 'task') {
          targets.push({ targetScope: 'task', targetSubId: '', label: `Anotações: ${task.title}` });
        }
        (task.subtasks || []).forEach(s => {
          if (!(scope === 'drawer' && s.id === ui.editingSubId)) {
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
            <button type="button" class="block-menu-item" data-block-cmd="move-to" data-target-scope="${t.targetScope}" data-target-sub-id="${escapeHtml(t.targetSubId)}">
              <span class="block-menu-icon">↳</span>
              <span class="block-menu-item-label">${escapeHtml(t.label)}</span>
            </button>
          `).join('')}
        ` : ''}
      `;
    }

    el.blockSubmenuPortal.innerHTML = html;
    el.blockSubmenuPortal.hidden = false;
    el.blockSubmenuPortal.scrollTop = 0;

    const menuRect = el.blockMenuPortal.getBoundingClientRect();
    const trigRect = triggerEl.getBoundingClientRect();
    const subRect = el.blockSubmenuPortal.getBoundingClientRect();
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

    el.blockSubmenuPortal.style.left = `${Math.round(left)}px`;
    el.blockSubmenuPortal.style.top = `${Math.round(top)}px`;
  }

  function openBlockMenu(scope, blockId, mode, anchorEl) {
    const ctx = getBlockContainer(scope);
    const block = ctx?.owner.blocks.find(b => b.id === blockId);
    if (!block) return;

    closeBlockSubmenu();
    ui.blockMenu = { scope, blockId, mode, submenu: null };
    document.querySelectorAll('.notion-block.menu-open').forEach(n => n.classList.remove('menu-open'));
    ctx.rootEl.querySelector(`.notion-block[data-block-scope="${scope}"][data-block-id="${blockId}"]`)?.classList.add('menu-open');

    if (mode === 'add') {
      el.blockMenuPortal.innerHTML = `
        <div class="block-menu-label">Inserir bloco</div>
        ${BLOCK_TYPES_CATALOG.map(item => `
          <button type="button" class="block-menu-item" data-block-cmd="insert" data-type="${item.type}">
            <span class="block-menu-icon">${item.icon}</span>
            <span class="block-menu-item-label">${escapeHtml(item.label)}</span>
          </button>
        `).join('')}
      `;
    } else {
      el.blockMenuPortal.innerHTML = `
        <div class="block-menu-search-wrap">
          <input type="text" class="block-menu-search" id="blockMenuSearchInput" placeholder="Pesquisar ações..." autocomplete="off">
        </div>
        <div id="blockMenuActionsBody">
          ${renderBlockActionsBody(block, '')}
        </div>
      `;
    }

    el.blockMenuPortal.hidden = false;
    el.blockMenuPortal.scrollTop = 0;

    const anchorRect = anchorEl.getBoundingClientRect();
    const menuRect = el.blockMenuPortal.getBoundingClientRect();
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

    el.blockMenuPortal.style.left = `${Math.round(left)}px`;
    el.blockMenuPortal.style.top = `${Math.round(top)}px`;

    if (mode === 'actions') {
      document.getElementById('blockMenuSearchInput')?.focus();
    }
  }

  function renderNotionBlock(block, scope = 'drawer', index = 0, allBlocks = []) {
    const isMenuOpen = ui.blockMenu?.scope === scope && ui.blockMenu.blockId === block.id;
    const isFocused = ui.focusedBlockKey === `${scope}:${block.id}`;
    const isToggle = TOGGLE_BLOCK_TYPES.has(block.type);

    const placeholders = {
      text: "Digite '/' para blocos...",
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
              data-placeholder="${escapeHtml(placeholders[block.type] || placeholders.toggle)}"
            >${block.html ? sanitizeRichHtml(block.html) : ''}</div>
          </div>
          ${block.open ? `<div
            class="block-toggle-body rich-notes"
            contenteditable="true"
            data-block-toggle-body
            data-placeholder="Escreva ou cole tabelas dentro desta lista..."
          >${block.bodyHtml ? sanitizeRichHtml(block.bodyHtml) : ''}</div>` : ''}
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
          data-placeholder="${escapeHtml(placeholders[block.type] || placeholders.text)}"
        >${block.html ? sanitizeRichHtml(block.html) : ''}</div>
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
      data-block-id="${escapeHtml(block.id)}"
      data-block-scope="${scope}"
      data-block-type="${escapeHtml(block.type)}"
      ${block.textColor ? `data-block-fg="${escapeHtml(block.textColor)}"` : ''}
      ${block.bgColor ? `data-block-bg="${escapeHtml(block.bgColor)}"` : ''}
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

  function renderSubDrawer() {
    const task = ui.openTaskId ? getTask(ui.openTaskId) : null;
    const sub = task && ui.editingSubId ? task.subtasks.find(s => s.id === ui.editingSubId) : null;

    if (!sub) {
      el.subDrawer.hidden = true;
      el.subDrawerBackdrop.hidden = true;
      return;
    }

    if (!Array.isArray(sub.blocks) || sub.blocks.length === 0) {
      sub.blocks = [{ id: uid('blk'), type: 'text', html: '', done: false }];
    }

    el.subDrawer.hidden = false;
    el.subDrawerBackdrop.hidden = false;

    const tagsHtml = (sub.tags || []).map(tag => {
      const isPicking = ui.tagColorPicker?.scope === 'drawer' && ui.tagColorPicker.tag === tag;
      return `<span class="tag-pill-wrap">
        <span class="tag-pill clickable" style="${getTagStyleAttr(tag)}" data-drawer-action="open-tag-color" data-tag="${escapeHtml(tag)}" title="Clique para mudar a cor">
          ${escapeHtml(tag)}
          <button type="button" class="tag-remove-btn" data-drawer-action="remove-tag" data-tag="${escapeHtml(tag)}" aria-label="Remover tag ${escapeHtml(tag)}">&times;</button>
        </span>
        ${isPicking ? renderTagColorPopover(tag, 'drawer') : ''}
      </span>`;
    }).join('');

    el.subDrawer.innerHTML = `
      <div class="drawer-header">
        <span class="drawer-title">Detalhes da subtarefa</span>
        <button type="button" class="drawer-close-btn" data-drawer-action="close" aria-label="Fechar painel">&times;</button>
      </div>

      <div class="drawer-body">
        <div class="drawer-field">
          <label class="drawer-label" for="drawerSubTitle">Título</label>
          <input type="text" id="drawerSubTitle" class="drawer-input" data-drawer-edit="title" value="${escapeHtml(sub.title)}" placeholder="Nome da subtarefa">
        </div>

        <div class="drawer-field">
          <label class="drawer-label">Prazo e dias</label>
          <button
            type="button"
            class="date-picker-trigger full-width ${(sub.dueDate || (sub.scheduledDates || []).length || (sub.repeatDays || []).length) ? 'has-value' : ''}"
            data-open-cal="drawer-sub"
          >
            ${getCalendarIcon()}
            <span>${escapeHtml(formatDateTriggerText(sub.dueDate, sub.scheduledDates, sub.recurrence === 'custom_days' ? sub.repeatDays : [], 'Selecionar data ou dias...'))}</span>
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
            ${ui.addingDrawerTag
              ? `<input type="text" id="drawerNewTagInput" class="tag-inline-input" placeholder="Nova tag..." maxlength="24" aria-label="Nova tag">`
              : `<button type="button" class="tag-add-trigger tag-add-plus-btn" data-drawer-action="open-tag-input" title="Adicionar tag" aria-label="Adicionar tag">+</button>`}
          </div>
        </div>

        <div class="drawer-divider"></div>

        <div class="notion-editor" id="drawerBlockEditor" data-editor-scope="drawer">
          ${sub.blocks.map((b, i) => renderNotionBlock(b, 'drawer', i, sub.blocks)).join('')}
          <div class="notion-editor-tail" data-editor-append="drawer" title="Clique para adicionar um bloco">
            <span class="notion-editor-tail-hint">+ Clique para adicionar um bloco...</span>
          </div>
        </div>
      </div>

      <div class="drawer-footer">
        <button type="button" class="btn-delete" data-drawer-action="ask-delete">
          ${getTrashIcon(14)}
          <span>Excluir</span>
        </button>
        <button type="button" class="btn-add" data-drawer-action="close">Concluído</button>
      </div>
    `;
  }

  function isSubtaskForToday(sub) {
    const today = todayISO();
    if (!sub.dueDate) return !sub.done;
    if (sub.dueDate === today) return true;
    return sub.dueDate < today && !sub.done;
  }

  function filterSubtasks(subtasks, filter) {
    const today = todayISO();
    if (filter === 'today') {
      return subtasks.filter(isSubtaskForToday);
    }
    if (filter === 'pending') {
      return subtasks.filter(s => !s.done);
    }
    if (filter === 'upcoming') {
      return subtasks.filter(s => Boolean(s.dueDate && s.dueDate > today));
    }
    if (filter === 'done') {
      return subtasks.filter(s => s.done);
    }
    return subtasks.slice();
  }

  function renderTaskPage(task) {
    if (!Array.isArray(task.blocks) || task.blocks.length === 0) {
      task.blocks = [{ id: uid('blk'), type: 'text', html: '', done: false }];
    }
    const activeFilter = state.subtaskFilter || 'today';
    const filteredSubs = filterSubtasks(task.subtasks, activeFilter);
    const totalSub = filteredSubs.length;
    const doneSub = filteredSubs.filter(s => s.done).length;
    const pct = totalSub > 0 ? Math.round((doneSub / totalSub) * 100) : 0;
    const hiddenCount = task.subtasks.length - filteredSubs.length;

    const sortedSubs = filteredSubs.slice().sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      return 0;
    });

    const filterOptionsHtml = Object.entries(SUBTASK_FILTERS)
      .map(([key, label]) => `<option value="${key}" ${activeFilter === key ? 'selected' : ''}>${escapeHtml(label)}</option>`)
      .join('');

    const taskTagsHtml = (task.tags || []).map(tag => {
      const isPicking = ui.tagColorPicker?.scope === 'task' && ui.tagColorPicker.tag === tag;
      return `<span class="tag-pill-wrap">
        <span class="tag-pill clickable" style="${getTagStyleAttr(tag)}" data-action="open-task-tag-color" data-tag="${escapeHtml(tag)}" title="Clique para mudar a cor">
          ${escapeHtml(tag)}
          <button type="button" class="tag-remove-btn" data-action="remove-task-tag" data-tag="${escapeHtml(tag)}" title="Remover tag" aria-label="Remover tag ${escapeHtml(tag)}">&times;</button>
        </span>
        ${isPicking ? renderTagColorPopover(tag, 'task') : ''}
      </span>`;
    }).join('');

    el.taskPageView.innerHTML = `
      <div class="task-page-topbar">
        <div class="task-page-nav">
          <button type="button" class="menu-btn" data-toggle-sidebar title="Mostrar menu lateral" aria-label="Mostrar menu lateral">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="2.25" y="3" width="13.5" height="12" rx="2.25" stroke="currentColor" stroke-width="1.4"/>
              <path d="M6.75 3V15" stroke="currentColor" stroke-width="1.4"/>
            </svg>
          </button>
          <button type="button" class="back-btn" data-action="go-back">
            <span>${escapeHtml(getPageById(task.pageId).name)}</span>
          </button>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current" id="pageBreadcrumbTitle">${escapeHtml(task.title)}</span>
        </div>

        <div class="task-page-actions">
          <button type="button" class="btn-status-pill ${task.done ? 'is-done' : ''}" data-action="page-toggle-done">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.2 6.2L4.8 8.8L9.8 3.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>${task.done ? 'Concluída' : 'Concluir'}</span>
          </button>
          <button type="button" class="btn-delete" data-action="ask-page-delete" title="Excluir tarefa">
            ${getTrashIcon(14)}
            <span>Excluir</span>
          </button>
        </div>
      </div>

      <div class="task-page-grid">
        <div class="task-page-main">
          <input
            type="text"
            class="notion-title-input ${task.done ? 'is-done' : ''}"
            value="${escapeHtml(task.title)}"
            data-page-edit="title"
            placeholder="Sem título"
            aria-label="Título da tarefa"
          >

          <div class="notion-props">
            <div class="notion-prop-row">
              <span class="notion-prop-label">Prazo</span>
              <div class="notion-prop-value">
                <button
                  type="button"
                  class="date-picker-trigger ${task.dueDate ? 'has-value' : ''}"
                  data-open-cal="task-page"
                  aria-label="Prazo da tarefa"
                >
                  ${getCalendarIcon()}
                  <span>${escapeHtml(task.dueDate ? formatDateLabel(task.dueDate) : 'Sem prazo')}</span>
                </button>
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
              ? `<ul class="subtask-list">${sortedSubs.map(renderSubtaskRow).join('')}</ul>`
              : `<div class="subtask-empty-hint">
                  ${hiddenCount > 0
                    ? `Nenhuma subtarefa em "${escapeHtml(SUBTASK_FILTERS[activeFilter])}" (${hiddenCount} ${hiddenCount === 1 ? 'oculta em outras datas/status' : 'ocultas em outras datas/status'}).`
                    : 'Nenhuma subtarefa aqui ainda.'}
                </div>`}
          </section>
        </div>

        <section class="page-section notes-column">
          <div class="page-section-title">
            <span>Anotações</span>
          </div>
          <div
            class="notion-notes rich-notes"
            contenteditable="true"
            data-page-edit="notes"
            data-placeholder="Cole tabelas, textos formatados ou escreva anotações..."
            role="textbox"
            aria-multiline="true"
          >${formatStoredNotesHtml(task.notes || '')}</div>

          <div class="notion-editor task-notes-blocks" id="taskBlockEditor" data-editor-scope="task">
            ${task.blocks.map((b, i) => renderNotionBlock(b, 'task', i, task.blocks)).join('')}
            <div class="notion-editor-tail" data-editor-append="task" title="Clique para adicionar um bloco">
              <span class="notion-editor-tail-hint">+ Clique para adicionar um bloco...</span>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderSubtaskPage(task, sub) {
    const checklist = sub.checklist || [];
    const totalSteps = checklist.length;
    const doneSteps = checklist.filter(c => c.done).length;
    const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;

    const tagsHtml = (sub.tags || []).map(tag => `
      <span class="tag-pill" style="${getTagStyleAttr(tag)}">
        ${escapeHtml(tag)}
        <button type="button" class="tag-remove-btn" data-subpage-action="remove-tag" data-tag="${escapeHtml(tag)}" title="Remover tag" aria-label="Remover tag ${escapeHtml(tag)}">&times;</button>
      </span>
    `).join('');

    const checklistHtml = checklist.map(item => `
      <li class="checklist-row ${item.done ? 'done' : ''}" data-check-id="${escapeHtml(item.id)}">
        <button type="button" class="sub-check" data-subpage-action="toggle-check" aria-label="Concluir passo">
          <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 6.2L4.9 8.6L9.6 3.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <input type="text" class="checklist-text" value="${escapeHtml(item.text)}" data-subpage-check-edit aria-label="Editar passo">
        <button type="button" class="sub-del" data-subpage-action="del-check" title="Excluir passo" aria-label="Excluir passo">${getTrashIcon(13)}</button>
      </li>
    `).join('');

    el.taskPageView.innerHTML = `
      <div class="task-page-topbar">
        <div class="task-page-nav">
          <button type="button" class="menu-btn" data-toggle-sidebar title="Mostrar menu lateral" aria-label="Mostrar menu lateral">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <rect x="2.25" y="3" width="13.5" height="12" rx="2.25" stroke="currentColor" stroke-width="1.4"/>
              <path d="M6.75 3V15" stroke="currentColor" stroke-width="1.4"/>
            </svg>
          </button>
          <button type="button" class="breadcrumb-link" data-subpage-action="go-list">
            <span>${escapeHtml(getPageById(task.pageId).name)}</span>
          </button>
          <span class="breadcrumb-sep">/</span>
          <button type="button" class="breadcrumb-link" data-subpage-action="go-parent">
            <span>${escapeHtml(task.title)}</span>
          </button>
          <span class="breadcrumb-sep">/</span>
          <span class="breadcrumb-current" id="subPageBreadcrumbTitle">${escapeHtml(sub.title)}</span>
        </div>

        <div class="task-page-actions">
          <button type="button" class="btn-status-pill ${sub.done ? 'is-done' : ''}" data-subpage-action="toggle-done">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.2 6.2L4.8 8.8L9.8 3.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>${sub.done ? 'Concluída' : 'Concluir'}</span>
          </button>
          <button type="button" class="btn-delete" data-subpage-action="ask-delete" title="Excluir subtarefa">
            ${getTrashIcon(14)}
            <span>Excluir</span>
          </button>
        </div>
      </div>

      <div class="task-page-grid">
        <div class="task-page-main">
          <input
            type="text"
            class="notion-title-input ${sub.done ? 'is-done' : ''}"
            value="${escapeHtml(sub.title)}"
            data-subpage-edit="title"
            placeholder="Sem título"
            aria-label="Título da subtarefa"
          >

          <div class="notion-props">
            <div class="notion-prop-row">
              <span class="notion-prop-label">Prazo</span>
              <div class="notion-prop-value notion-tags-row">
                <input type="date" class="clean-date" value="${escapeHtml(sub.dueDate || '')}" data-subpage-edit="dueDate" aria-label="Prazo da subtarefa">
                <button type="button" class="quick-chip" data-subpage-date="today">Hoje</button>
                <button type="button" class="quick-chip" data-subpage-date="tomorrow">Amanhã</button>
                <button type="button" class="quick-chip" data-subpage-date="nextweek">+7 dias</button>
                ${sub.dueDate ? `<button type="button" class="quick-chip" data-subpage-date="clear">Limpar</button>` : ''}
              </div>
            </div>

            <div class="notion-prop-row">
              <span class="notion-prop-label">Recorrência</span>
              <div class="notion-prop-value">
                <select class="clean-select" data-subpage-edit="recurrence" aria-label="Recorrência da subtarefa">
                  ${recurrenceOptionsHtml(sub.recurrence || 'none')}
                </select>
              </div>
            </div>

            <div class="notion-prop-row">
              <span class="notion-prop-label">Tags</span>
              <div class="notion-prop-value notion-tags-row">
                ${tagsHtml}
                <input type="text" class="tag-inline-input" id="subPageNewTag" placeholder="+ Nova tag..." maxlength="24" aria-label="Adicionar tag à subtarefa">
              </div>
            </div>
          </div>

          <section class="page-section">
            <div class="page-section-title">
              <div class="section-title-left">
                <span>Checklist / Passos</span>
                <span class="page-section-count">${doneSteps}/${totalSteps}</span>
              </div>
            </div>

            ${totalSteps > 0 ? `<div class="progress-strip"><div class="progress-strip-fill" style="width:${pct}%"></div></div>` : ''}

            ${totalSteps > 0 ? `<ul class="checklist-list">${checklistHtml}</ul>` : ''}

            <div class="checklist-add-row">
              <input type="text" id="subPageNewCheck" placeholder="+ Adicionar passo ou detalhe e pressionar Enter...">
              <button type="button" class="btn-add" data-subpage-action="add-check">Adicionar</button>
            </div>
          </section>
        </div>

        <section class="page-section notes-column">
          <div class="page-section-title">
            <span>Anotações</span>
          </div>
          <div
            class="notion-notes rich-notes"
            contenteditable="true"
            data-subpage-edit="notes"
            data-placeholder="Cole tabelas, textos formatados ou escreva anotações..."
            role="textbox"
            aria-multiline="true"
          >${formatStoredNotesHtml(sub.notes || '')}</div>
        </section>
      </div>
    `;
  }

  function renderTasks(tasks) {
    if (tasks.length === 0) {
      el.taskList.innerHTML = `<div class="empty-state">Nenhuma tarefa por aqui. Adicione uma acima para começar.</div>`;
      return;
    }

    if (ui.view === 'completed') {
      el.taskList.innerHTML = tasks.map(renderTaskCard).join('');
      return;
    }

    const active = tasks.filter(t => !t.done);
    const done = tasks.filter(t => t.done);

    let html = active.map(renderTaskCard).join('');
    if (done.length > 0) {
      html += done.map(renderTaskCard).join('');
    }
    el.taskList.innerHTML = html;
  }

  function renderAll() {
    renderTheme();
    renderSidebarVisibility();
    renderSidebar();

    const activePageTask = ui.openTaskId ? getTask(ui.openTaskId) : null;
    if (activePageTask) {
      const activeSub = ui.openSubId ? activePageTask.subtasks.find(s => s.id === ui.openSubId) : null;
      el.listView.hidden = true;
      el.taskPageView.hidden = false;
      if (activeSub) {
        renderSubtaskPage(activePageTask, activeSub);
      } else {
        ui.openSubId = null;
        renderTaskPage(activePageTask);
      }
      renderSubDrawer();
    } else {
      ui.openTaskId = null;
      ui.openSubId = null;
      ui.editingSubId = null;
      el.taskPageView.hidden = true;
      el.listView.hidden = false;
      renderSubDrawer();
      const tasks = getVisibleTasks();
      renderHeader(tasks);
      renderTasks(tasks);
    }
  }

  function isMobileViewport() {
    return window.matchMedia('(max-width: 780px)').matches;
  }

  function closeMobileMenu() {
    el.sidebar.classList.remove('open');
    el.sidebarBackdrop.classList.remove('open');
  }

  function handleShowSidebar() {
    if (isMobileViewport()) {
      el.sidebar.classList.add('open');
      el.sidebarBackdrop.classList.add('open');
    } else {
      state.sidebarHidden = false;
      save();
      renderSidebarVisibility();
    }
  }

  function submitPageNewSubtask() {
    const task = getTask(ui.openTaskId);
    if (!task) return;
    const titleEl = document.getElementById('pageNewSubTitle');
    const tagsEl = document.getElementById('pageNewSubTags');
    const recEl = document.getElementById('pageNewSubRecurrence');
    const title = titleEl?.value.trim();
    if (!title) {
      titleEl?.focus();
      return;
    }

    let recurrence = recEl?.value || 'none';
    const repeatDays = recurrence === 'custom_days' || (recurrence === 'none' && ui.newSubRepeatDays.length > 0)
      ? [...ui.newSubRepeatDays]
      : [];
    if (repeatDays.length > 0) {
      recurrence = 'custom_days';
    }

    const sortedPicked = [...new Set([ui.newSubDue, ...ui.newSubDates].filter(Boolean))].sort();
    let dueDate = sortedPicked[0] || '';
    let scheduledDates = sortedPicked.slice(1);

    if (!dueDate) {
      dueDate = recurrence !== 'none'
        ? getDefaultDueDateForRecurrence(recurrence, repeatDays)
        : (state.subtaskFilter === 'today' ? todayISO() : '');
    }

    const tags = [];
    const parsedTags = parseTagList(tagsEl?.value);
    addUniqueTags(tags, parsedTags);
    parsedTags.forEach(ensureTagColor);

    task.subtasks.push({
      id: uid('s'),
      title,
      notes: '',
      done: false,
      dueDate,
      recurrence,
      repeatDays,
      scheduledDates,
      tags,
      blocks: [{ id: uid('blk'), type: 'text', html: '', done: false }]
    });

    closeAddSubModal();
    syncTaskCompletionFromSubtasks(task);
    save();
    renderAll();
  }

  // Events
  document.addEventListener('click', e => {
    if (e.target.closest('[data-toggle-sidebar]')) {
      handleShowSidebar();
      return;
    }

    const pickColorBtn = e.target.closest('[data-pick-tag-color]');
    if (pickColorBtn) {
      e.stopPropagation();
      const tag = pickColorBtn.dataset.tag;
      const colorKey = pickColorBtn.dataset.pickTagColor;
      setTagColor(tag, colorKey);
      ui.tagColorPicker = null;
      save();
      renderAll();
      return;
    }

    if (ui.tagColorPicker && !e.target.closest('[data-tag-popover]') && !e.target.closest('[data-action="open-task-tag-color"]') && !e.target.closest('[data-drawer-action="open-tag-color"]')) {
      ui.tagColorPicker = null;
      renderAll();
    }
  });

  el.btnHideSidebar.addEventListener('click', () => {
    if (isMobileViewport()) {
      closeMobileMenu();
    } else {
      state.sidebarHidden = true;
      save();
      renderSidebarVisibility();
    }
  });

  el.sidebarBackdrop.addEventListener('click', closeMobileMenu);

  function openNewPageForm() {
    el.newPageForm.hidden = false;
    el.newPageInput.value = '';
    el.newPageInput.focus();
  }

  function commitRenamePage(pageId, newName) {
    // Ignore stale calls (e.g. the focusout fired when the input is removed after Enter/Escape).
    if (!pageId || ui.renamingPageId !== pageId) return;
    const page = state.pages.find(p => p.id === pageId);
    ui.renamingPageId = null;
    if (page && newName.trim()) {
      page.name = newName.trim();
      save();
    }
    renderAll();
  }

  el.btnAddPage.addEventListener('click', openNewPageForm);
  el.btnAddPageBottom.addEventListener('click', openNewPageForm);

  el.newPageForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = el.newPageInput.value.trim();
    if (!name) return;
    const newPage = { id: uid('page'), name };
    state.pages.push(newPage);
    state.activePageId = newPage.id;
    ui.view = 'all';
    ui.openTaskId = null;
    ui.openSubId = null;
    ui.editingSubId = null;
    closeBlockMenu();
    el.newPageInput.value = '';
    el.newPageForm.hidden = true;
    save();
    closeMobileMenu();
    renderAll();
    el.newTaskTitle.focus();
  });

  el.newPageInput.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      el.newPageForm.hidden = true;
      el.newPageInput.value = '';
    }
  });

  el.newPageInput.addEventListener('blur', () => {
    if (!el.newPageInput.value.trim()) {
      el.newPageForm.hidden = true;
    }
  });

  el.navPages.addEventListener('click', e => {
    const delBtn = e.target.closest('[data-delete-page]');
    if (delBtn) {
      e.stopPropagation();
      const pageId = delBtn.dataset.deletePage;
      const page = state.pages.find(p => p.id === pageId);
      if (!page) return;
      const count = getPageTasks(pageId).length;
      const msg = count > 0
        ? `Tem certeza que deseja excluir a página "${page.name}" e as ${count} ${count === 1 ? 'tarefa' : 'tarefas'} dentro dela?`
        : `Tem certeza que deseja excluir a página "${page.name}"?`;
      openConfirmModal('Excluir página?', msg, () => {
        state.pages = state.pages.filter(p => p.id !== pageId);
        state.tasks = state.tasks.filter(t => t.pageId !== pageId);
        if (state.pages.length === 0) {
          state.pages.push({ id: uid('page'), name: 'Geral' });
        }
        if (state.activePageId === pageId) {
          state.activePageId = state.pages[0].id;
          ui.openTaskId = null;
          ui.openSubId = null;
          ui.editingSubId = null;
          closeBlockMenu();
        }
        save();
        renderAll();
      });
      return;
    }

    const renBtn = e.target.closest('[data-rename-page]');
    if (renBtn) {
      e.stopPropagation();
      ui.renamingPageId = renBtn.dataset.renamePage;
      renderSidebar();
      const inp = el.navPages.querySelector('[data-rename-page-input]');
      inp?.focus();
      inp?.select();
      return;
    }

    const openBtn = e.target.closest('[data-open-page]');
    if (!openBtn) return;
    state.activePageId = openBtn.dataset.openPage;
    ui.view = 'all';
    ui.openTaskId = null;
    ui.openSubId = null;
    ui.editingSubId = null;
    closeBlockMenu();
    save();
    closeMobileMenu();
    renderAll();
  });

  el.navPages.addEventListener('keydown', e => {
    if (!e.target.hasAttribute('data-rename-page-input')) return;
    const pageId = e.target.closest('[data-page-id]')?.dataset.pageId;
    if (e.key === 'Enter') {
      e.preventDefault();
      commitRenamePage(pageId, e.target.value);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      ui.renamingPageId = null;
      renderSidebar();
    }
  });

  el.navPages.addEventListener('focusout', e => {
    if (!e.target.hasAttribute('data-rename-page-input')) return;
    const pageId = e.target.closest('[data-page-id]')?.dataset.pageId;
    commitRenamePage(pageId, e.target.value);
  });

  el.viewTitleInput.addEventListener('input', e => {
    const page = getActivePage();
    const val = e.target.value.trim();
    if (val) {
      page.name = val;
      save();
      renderSidebar();
    }
  });

  el.viewTitleInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      el.viewTitleInput.blur();
    }
  });

  el.viewTitleInput.addEventListener('blur', () => {
    // Empty names are never saved; restore the current name instead of leaving a blank title.
    const page = getActivePage();
    if (el.viewTitleInput.value.trim() !== page.name) {
      el.viewTitleInput.value = page.name;
    }
  });

  el.pageViewTabs.addEventListener('click', e => {
    const btn = e.target.closest('[data-view]');
    if (!btn) return;
    ui.view = btn.dataset.view;
    renderAll();
  });

  el.btnToggleTheme.addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    state.themeManual = true;
    save();
    renderAll();
  });

  el.searchInput.addEventListener('input', e => {
    ui.search = e.target.value;
    renderAll();
  });

  el.addTaskForm.addEventListener('submit', e => {
    e.preventDefault();
    const title = el.newTaskTitle.value.trim();
    if (!title) {
      el.newTaskTitle.focus();
      return;
    }
    const dueDate = ui.newTaskDue || '';
    const task = {
      id: uid('t'),
      pageId: getActivePage().id,
      title,
      notes: '',
      dueDate,
      recurrence: 'none',
      tags: [],
      blocks: [{ id: uid('blk'), type: 'text', html: '', done: false }],
      done: ui.view === 'completed',
      subtasks: [],
      createdAt: Date.now()
    };
    state.tasks.unshift(task);
    el.newTaskTitle.value = '';
    ui.newTaskDue = '';
    closeCalendar();
    save();
    renderAll();
  });

  // List view clicks
  el.taskList.addEventListener('click', e => {
    const card = e.target.closest('.task-card');
    if (!card) return;
    const task = getTask(card.dataset.taskId);
    if (!task) return;

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;

    if (actionEl.dataset.action === 'toggle-done') {
      e.stopPropagation();
      toggleTaskDone(task);
    } else if (actionEl.dataset.action === 'open-page') {
      openTaskPage(task.id);
    }
  });

  // Dedicated Task Page & Subtask Page events
  function submitSubPageChecklist() {
    const task = getTask(ui.openTaskId);
    const sub = task?.subtasks.find(s => s.id === ui.openSubId);
    const input = document.getElementById('subPageNewCheck');
    if (!sub || !input) return;
    const text = input.value.trim();
    if (!text) {
      input.focus();
      return;
    }
    if (!Array.isArray(sub.checklist)) sub.checklist = [];
    sub.checklist.push({ id: uid('c'), text, done: false });
    save();
    renderAll();
    document.getElementById('subPageNewCheck')?.focus();
  }

  el.taskPageView.addEventListener('click', e => {
    const task = getTask(ui.openTaskId);
    if (!task) return;

    // Subtask Detail Page Actions
    const subDateBtn = e.target.closest('[data-subpage-date]');
    if (subDateBtn && ui.openSubId) {
      const sub = task.subtasks.find(s => s.id === ui.openSubId);
      if (!sub) return;
      const mode = subDateBtn.dataset.subpageDate;
      if (mode === 'today') sub.dueDate = todayISO();
      else if (mode === 'tomorrow') sub.dueDate = offsetISO(1);
      else if (mode === 'nextweek') sub.dueDate = offsetISO(7);
      else sub.dueDate = '';
      syncTaskCompletionFromSubtasks(task);
      save();
      renderAll();
      return;
    }

    const subPageActEl = e.target.closest('[data-subpage-action]');
    if (subPageActEl && ui.openSubId) {
      const sub = task.subtasks.find(s => s.id === ui.openSubId);
      if (!sub) return;
      const act = subPageActEl.dataset.subpageAction;

      if (act === 'go-list') {
        closeTaskPage();
      } else if (act === 'go-parent') {
        closeSubPage();
      } else if (act === 'toggle-done') {
        toggleSubtaskDone(task, sub);
      } else if (act === 'ask-delete') {
        openConfirmModal(
          'Excluir subtarefa?',
          `Tem certeza que deseja excluir "${sub.title}"?`,
          () => {
            task.subtasks = task.subtasks.filter(s => s.id !== sub.id);
            ui.openSubId = null;
            syncTaskCompletionFromSubtasks(task);
            save();
            renderAll();
          }
        );
      } else if (act === 'remove-tag') {
        const tag = subPageActEl.dataset.tag;
        sub.tags = (sub.tags || []).filter(t => t !== tag);
        save();
        renderAll();
      } else if (act === 'add-check') {
        submitSubPageChecklist();
      } else if (act === 'toggle-check') {
        const checkId = e.target.closest('[data-check-id]')?.dataset.checkId;
        const item = (sub.checklist || []).find(c => c.id === checkId);
        if (item) {
          item.done = !item.done;
          save();
          renderAll();
        }
      } else if (act === 'del-check') {
        const checkId = e.target.closest('[data-check-id]')?.dataset.checkId;
        const item = (sub.checklist || []).find(c => c.id === checkId);
        if (!item) return;
        openConfirmModal(
          'Excluir passo?',
          `Tem certeza que deseja excluir "${item.text}"?`,
          () => {
            sub.checklist = (sub.checklist || []).filter(c => c.id !== checkId);
            save();
            renderAll();
          }
        );
      }
      return;
    }

    const actionEl = e.target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === 'go-back') {
      closeTaskPage();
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
    } else if (action === 'add-sub') {
      submitPageNewSubtask();
    } else if (action === 'toggle-sub') {
      const subId = e.target.closest('[data-sub-id]')?.dataset.subId;
      const sub = task.subtasks.find(s => s.id === subId);
      if (sub) toggleSubtaskDone(task, sub);
    } else if (action === 'open-sub-page') {
      const subId = e.target.closest('[data-sub-id]')?.dataset.subId;
      if (subId) openSubPage(subId);
    } else if (action === 'open-sub-drawer') {
      const subId = e.target.closest('[data-sub-id]')?.dataset.subId;
      if (subId) openSubDrawer(subId);
    } else if (action === 'open-task-tag-color') {
      const tag = actionEl.dataset.tag;
      if (!tag) return;
      ui.tagColorPicker = ui.tagColorPicker?.scope === 'task' && ui.tagColorPicker.tag === tag
        ? null
        : { scope: 'task', tag };
      renderAll();
    } else if (action === 'remove-task-tag') {
      e.stopPropagation();
      const tag = actionEl.dataset.tag;
      if (tag) {
        task.tags = (task.tags || []).filter(t => t !== tag);
        if (ui.tagColorPicker?.tag === tag) ui.tagColorPicker = null;
        save();
        renderAll();
      }
    } else if (action === 'ask-del-sub') {
      const subId = e.target.closest('[data-sub-id]')?.dataset.subId;
      const sub = task.subtasks.find(s => s.id === subId);
      if (!sub) return;
      openConfirmModal(
        'Excluir subtarefa?',
        `Tem certeza que deseja excluir "${sub.title}"?`,
        () => {
          task.subtasks = task.subtasks.filter(s => s.id !== subId);
          if (ui.editingSubId === subId) ui.editingSubId = null;
          syncTaskCompletionFromSubtasks(task);
          save();
          renderAll();
        }
      );
    }
  });

  el.taskPageView.addEventListener('input', e => {
    const task = getTask(ui.openTaskId);
    if (!task) return;

    const subPageField = e.target.dataset.subpageEdit;
    if (subPageField && ui.openSubId) {
      const sub = task.subtasks.find(s => s.id === ui.openSubId);
      if (!sub) return;
      if (subPageField === 'title') {
        const val = e.target.value.trim();
        if (val) {
          sub.title = val;
          const crumb = document.getElementById('subPageBreadcrumbTitle');
          if (crumb) crumb.textContent = val;
          save();
        }
      } else if (subPageField === 'notes') {
        sub.notes = readRichEditorHtml(e.target);
        save();
      }
      return;
    }

    const field = e.target.dataset.pageEdit;
    if (field === 'title') {
      const val = e.target.value.trim();
      if (val) {
        task.title = val;
        const crumb = document.getElementById('pageBreadcrumbTitle');
        if (crumb) crumb.textContent = val;
        save();
      }
    } else if (field === 'notes') {
      task.notes = readRichEditorHtml(e.target);
      save();
    }
  });

  el.taskPageView.addEventListener('change', e => {
    const task = getTask(ui.openTaskId);
    if (!task) return;

    if (ui.openSubId) {
      const sub = task.subtasks.find(s => s.id === ui.openSubId);
      if (!sub) return;
      const subPageField = e.target.dataset.subpageEdit;
      if (subPageField) {
        if (subPageField === 'title') {
          if (e.target.value.trim()) sub.title = e.target.value.trim();
        } else {
          sub[subPageField] = e.target.value;
          if (subPageField === 'recurrence') {
            applyRecurrenceDueDate(sub, e.target.value);
          }
        }
        save();
        renderAll();
        return;
      }
      if (e.target.hasAttribute('data-subpage-check-edit')) {
        const checkId = e.target.closest('[data-check-id]')?.dataset.checkId;
        const item = (sub.checklist || []).find(c => c.id === checkId);
        if (item && e.target.value.trim()) {
          item.text = e.target.value.trim();
          save();
        }
        return;
      }
    }

    if (e.target.id === 'subtaskFilterSelect') {
      state.subtaskFilter = e.target.value;
      save();
      renderAll();
      return;
    }

    const field = e.target.dataset.pageEdit;
    if (field) {
      if (field === 'title') {
        if (e.target.value.trim()) task.title = e.target.value.trim();
      } else {
        task[field] = e.target.value;
        if (field === 'recurrence') {
          applyRecurrenceDueDate(task, e.target.value);
        }
      }
      save();
      renderAll();
      return;
    }

    const subField = e.target.dataset.editSub;
    if (subField) {
      const subId = e.target.closest('[data-sub-id]')?.dataset.subId;
      const sub = task.subtasks.find(s => s.id === subId);
      if (!sub) return;
      const val = e.target.value;
      if (subField === 'title') {
        if (val.trim()) sub.title = val.trim();
        save();
      } else {
        sub[subField] = val;
        if (subField === 'recurrence') {
          applyRecurrenceDueDate(sub, val);
        }
        save();
        renderAll();
      }
    }
  });

  el.taskPageView.addEventListener('keydown', e => {
    const task = getTask(ui.openTaskId);
    if (!task) return;

    if (e.key === 'Enter' && e.target.id === 'subPageNewCheck') {
      e.preventDefault();
      submitSubPageChecklist();
      return;
    }

    if (e.target.id === 'subPageNewTag' && (e.key === 'Enter' || e.key === ',')) {
      e.preventDefault();
      const sub = task.subtasks.find(s => s.id === ui.openSubId);
      const parsed = parseTagList(e.target.value);
      if (sub && parsed.length) {
        if (!Array.isArray(sub.tags)) sub.tags = [];
        addUniqueTags(sub.tags, parsed);
        save();
        renderAll();
        document.getElementById('subPageNewTag')?.focus();
      }
      return;
    }

    if (e.key === 'Enter' && (e.target.id === 'pageNewSubTitle' || e.target.id === 'pageNewSubTags')) {
      e.preventDefault();
      submitPageNewSubtask();
      return;
    }

    if (e.target.id === 'pageNewTaskTag' && (e.key === 'Enter' || e.key === ',')) {
      e.preventDefault();
      const parsed = parseTagList(e.target.value);
      if (parsed.length) {
        if (!Array.isArray(task.tags)) task.tags = [];
        addUniqueTags(task.tags, parsed);
        parsed.forEach(ensureTagColor);
        save();
        renderAll();
        document.getElementById('pageNewTaskTag')?.focus();
      }
    }
  });

  // Subtask Edit Side Panel Events
  el.subDrawerBackdrop.addEventListener('click', closeSubDrawer);

  let committingDrawerTag = false;

  function addDrawerTag(keepOpen = false) {
    if (committingDrawerTag) return;
    committingDrawerTag = true;
    try {
      const task = getTask(ui.openTaskId);
      const sub = task?.subtasks.find(s => s.id === ui.editingSubId);
      const input = document.getElementById('drawerNewTagInput');
      if (!sub || !input) return;
      const parsed = parseTagList(input.value);
      ui.addingDrawerTag = keepOpen;
      if (parsed.length) {
        if (!Array.isArray(sub.tags)) sub.tags = [];
        addUniqueTags(sub.tags, parsed);
        parsed.forEach(ensureTagColor);
        save();
      }
      renderAll();
      if (keepOpen) {
        document.getElementById('drawerNewTagInput')?.focus();
      }
    } finally {
      committingDrawerTag = false;
    }
  }

  // Shared Notion Block Engine (used in both Task Page notes-column & Subtask Drawer)
  function getBlockContainer(scope) {
    const task = getTask(ui.openTaskId);
    if (!task) return null;
    if (scope === 'task') {
      if (!Array.isArray(task.blocks) || task.blocks.length === 0) {
        task.blocks = [{ id: uid('blk'), type: 'text', html: '', done: false }];
      }
      return { owner: task, rootEl: el.taskPageView, rerender: () => renderAll() };
    }
    if (scope === 'drawer') {
      const sub = task.subtasks.find(s => s.id === ui.editingSubId);
      if (!sub) return null;
      if (!Array.isArray(sub.blocks) || sub.blocks.length === 0) {
        sub.blocks = [{ id: uid('blk'), type: 'text', html: '', done: false }];
      }
      return { owner: sub, rootEl: el.subDrawer, rerender: () => renderAll() };
    }
    return null;
  }

  function focusBlockEditable(scope, blockId, atEnd = true) {
    const ctx = getBlockContainer(scope);
    if (!ctx) return;
    const editable = ctx.rootEl.querySelector(`.notion-block[data-block-scope="${scope}"][data-block-id="${blockId}"] [data-block-editable]`);
    if (!editable) return;
    editable.focus();
    if (atEnd) {
      const range = document.createRange();
      range.selectNodeContents(editable);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }

  function insertNewBlockAfter(owner, afterBlockId, type) {
    const idx = owner.blocks.findIndex(b => b.id === afterBlockId);
    const isTable = type === 'table';
    const newBlock = {
      id: uid('blk'),
      type: isTable ? 'text' : type,
      html: isTable
        ? '<table><tbody><tr><td>Coluna 1</td><td>Coluna 2</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table>'
        : '',
      bodyHtml: '',
      textColor: '',
      bgColor: '',
      open: TOGGLE_BLOCK_TYPES.has(type),
      done: false,
      wrap: true
    };
    const insertIdx = idx === -1 ? owner.blocks.length : idx + 1;
    owner.blocks.splice(insertIdx, 0, newBlock);
    return newBlock;
  }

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

  function copyBlockLink(scope, blockId) {
    const url = `${window.location.origin}${window.location.pathname}#task=${encodeURIComponent(ui.openTaskId || '')}&scope=${scope}&block=${encodeURIComponent(blockId)}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    showToast('Link do bloco copiado!');
  }

  function executeBlockMenuCommand(cmdBtn) {
    if (!cmdBtn || !ui.blockMenu) return;
    const { scope, blockId } = ui.blockMenu;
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
      save();
      renderAll();
      const body = document.getElementById('blockMenuActionsBody');
      const searchVal = document.getElementById('blockMenuSearchInput')?.value || '';
      if (body) {
        body.innerHTML = renderBlockActionsBody(block, searchVal);
      }
      return;
    }

    closeBlockMenu();
    if (!block) return;

    if (cmd === 'insert') {
      const currentPlain = (block.html || '').replace(/<[^>]*>/g, '').trim();
      let targetId;
      if (currentPlain === '/' || (currentPlain === '' && block.type === 'text' && type !== 'divider')) {
        if (type === 'table') {
          block.type = 'text';
          block.html = '<table><tbody><tr><td>Coluna 1</td><td>Coluna 2</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td></tr></tbody></table>';
        } else {
          block.type = type;
          block.html = '';
          if (TOGGLE_BLOCK_TYPES.has(type)) block.open = true;
        }
        targetId = block.id;
      } else {
        const created = insertNewBlockAfter(owner, block.id, type);
        targetId = created.id;
      }
      save();
      renderAll();
      focusBlockEditable(scope, targetId, true);
    } else if (cmd === 'turn-into') {
      block.type = type;
      if (TOGGLE_BLOCK_TYPES.has(type)) block.open = true;
      save();
      renderAll();
      focusBlockEditable(scope, block.id, true);
    } else if (cmd === 'set-fg') {
      const color = cmdBtn.dataset.color || 'default';
      block.textColor = color === 'default' ? '' : color;
      save();
      renderAll();
      focusBlockEditable(scope, block.id, true);
    } else if (cmd === 'set-bg') {
      const color = cmdBtn.dataset.color || 'default';
      block.bgColor = color === 'default' ? '' : color;
      save();
      renderAll();
      focusBlockEditable(scope, block.id, true);
    } else if (cmd === 'copy-link') {
      copyBlockLink(scope, block.id);
    } else if (cmd === 'duplicate') {
      const copy = { ...block, id: uid('blk') };
      owner.blocks.splice(idx + 1, 0, copy);
      save();
      renderAll();
      focusBlockEditable(scope, copy.id, true);
    } else if (cmd === 'move-up' && idx > 0) {
      const [moved] = owner.blocks.splice(idx, 1);
      owner.blocks.splice(idx - 1, 0, moved);
      save();
      renderAll();
      focusBlockEditable(scope, moved.id, true);
    } else if (cmd === 'move-down' && idx < owner.blocks.length - 1) {
      const [moved] = owner.blocks.splice(idx, 1);
      owner.blocks.splice(idx + 1, 0, moved);
      save();
      renderAll();
      focusBlockEditable(scope, moved.id, true);
    } else if (cmd === 'move-to') {
      const task = getTask(ui.openTaskId);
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
      const [moved] = owner.blocks.splice(idx, 1);
      if (owner.blocks.length === 0) {
        owner.blocks.push({ id: uid('blk'), type: 'text', html: '', bodyHtml: '', textColor: '', bgColor: '', open: false, done: false });
      }
      destOwner.blocks.push(moved);
      save();
      renderAll();
      showToast('Bloco movido!');
    } else if (cmd === 'delete') {
      owner.blocks = owner.blocks.filter(b => b.id !== block.id);
      if (owner.blocks.length === 0) {
        owner.blocks.push({ id: uid('blk'), type: 'text', html: '', bodyHtml: '', textColor: '', bgColor: '', open: false, done: false });
      }
      save();
      renderAll();
    }
  }

  // Block Menu & Submenu Portal Handlers
  el.blockMenuPortal.addEventListener('click', e => {
    const subBtn = e.target.closest('[data-block-submenu]');
    if (subBtn) {
      openBlockSubmenu(subBtn.dataset.blockSubmenu, subBtn);
      return;
    }
    const cmdBtn = e.target.closest('[data-block-cmd]');
    if (cmdBtn) executeBlockMenuCommand(cmdBtn);
  });

  el.blockMenuPortal.addEventListener('mouseover', e => {
    if (!ui.blockMenu || ui.blockMenu.mode !== 'actions') return;
    const subBtn = e.target.closest('[data-block-submenu]');
    if (subBtn) {
      if (ui.blockMenu.submenu !== subBtn.dataset.blockSubmenu) {
        openBlockSubmenu(subBtn.dataset.blockSubmenu, subBtn);
      }
      return;
    }
    if (e.target.closest('[data-block-cmd]')) {
      closeBlockSubmenu();
    }
  });

  el.blockMenuPortal.addEventListener('input', e => {
    if (e.target.id !== 'blockMenuSearchInput' || !ui.blockMenu) return;
    const ctx = getBlockContainer(ui.blockMenu.scope);
    const block = ctx?.owner.blocks.find(b => b.id === ui.blockMenu.blockId);
    const body = document.getElementById('blockMenuActionsBody');
    if (!block || !body) return;
    closeBlockSubmenu();
    body.innerHTML = renderBlockActionsBody(block, e.target.value);
  });

  el.blockSubmenuPortal.addEventListener('click', e => {
    const cmdBtn = e.target.closest('[data-block-cmd]');
    if (cmdBtn) executeBlockMenuCommand(cmdBtn);
  });

  document.addEventListener('mousedown', e => {
    if (
      ui.blockMenu &&
      !e.target.closest('#blockMenuPortal') &&
      !e.target.closest('#blockSubmenuPortal') &&
      !e.target.closest('[data-block-action="open-add"]') &&
      !e.target.closest('[data-block-action="open-actions"]')
    ) {
      closeBlockMenu();
    }
  });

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
          if (ui.blockMenu?.scope === scope && ui.blockMenu.blockId === blockId && ui.blockMenu.mode === 'add') {
            closeBlockMenu();
          } else {
            openBlockMenu(scope, blockId, 'add', blkActBtn);
          }
        } else if (act === 'open-actions') {
          if (ui.blockMenu?.scope === scope && ui.blockMenu.blockId === blockId && ui.blockMenu.mode === 'actions') {
            closeBlockMenu();
          } else {
            openBlockMenu(scope, blockId, 'actions', blkActBtn);
          }
        } else if (act === 'toggle-todo') {
          block.done = !block.done;
          save();
          renderAll();
        } else if (act === 'toggle-collapse') {
          block.open = !block.open;
          save();
          renderAll();
        } else if (act === 'copy-text') {
          const editable = blockEl.querySelector('[data-block-editable]');
          const wasNoWrap = blockEl.classList.contains('no-wrap');
          if (wasNoWrap) blockEl.classList.remove('no-wrap');
          const text = (editable ? editable.innerText : '').replace(/\u00a0/g, ' ').replace(/\n+$/, '');
          if (wasNoWrap) blockEl.classList.add('no-wrap');
          if (!text.trim()) {
            showToast('Nenhum texto para copiar');
            editable?.focus();
            return;
          }
          copyTextToClipboard(text).then(() => {
            blkActBtn.classList.add('copied');
            const label = blkActBtn.querySelector('.block-copy-label');
            if (label) label.textContent = 'Copiado!';
            showToast('Texto copiado!');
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
          save();
          renderAll();
          focusBlockEditable(scope, created.id, false);
        }
      }
    });

    rootEl.addEventListener('focusin', e => {
      const blk = e.target.closest(`.notion-block[data-block-scope="${scope}"]`);
      const nextKey = blk ? `${scope}:${blk.dataset.blockId}` : null;
      if (ui.focusedBlockKey !== nextKey) {
        rootEl.querySelectorAll('.notion-block.block-focused').forEach(n => n.classList.remove('block-focused'));
        ui.focusedBlockKey = nextKey;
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
        block.bodyHtml = readRichEditorHtml(e.target);
        save();
        return;
      }

      block.html = readRichEditorHtml(e.target);
      save();

      if ((e.target.textContent || '').trim() === '/') {
        if (!ui.blockMenu || ui.blockMenu.scope !== scope || ui.blockMenu.blockId !== blockId) {
          openBlockMenu(scope, blockId, 'add', e.target);
        }
      } else if (ui.blockMenu?.scope === scope && ui.blockMenu.blockId === blockId && ui.blockMenu.mode === 'add') {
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
        const copy = { ...block, id: uid('blk') };
        owner.blocks.splice(idx + 1, 0, copy);
        save();
        renderAll();
        focusBlockEditable(scope, copy.id, true);
        return;
      }

      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        copyBlockLink(scope, block.id);
        return;
      }

      const allowMultilineEnter = block.type === 'code' || (block.type === 'copy' && block.wrap !== false);
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !inTable && !allowMultilineEnter) {
        e.preventDefault();
        closeBlockMenu();
        const nextType = (block.type === 'todo' || block.type === 'bullet' || block.type === 'numbered') ? block.type : 'text';
        const created = insertNewBlockAfter(owner, block.id, nextType);
        save();
        renderAll();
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
            save();
            renderAll();
            focusBlockEditable(scope, block.id, false);
          } else if (owner.blocks.length > 1) {
            e.preventDefault();
            owner.blocks.splice(idx, 1);
            // Focus the previous block, or the new first block when deleting the first one.
            const focusTarget = owner.blocks[Math.max(0, idx - 1)];
            save();
            renderAll();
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
      e.dataTransfer.setData('text/plain', draggedBlockId);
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
      const [moved] = owner.blocks.splice(fromIdx, 1);
      owner.blocks.splice(toIdx, 0, moved);
      save();
      renderAll();
    });
  }

  bindNotionBlockEditor(el.taskPageView, 'task');
  bindNotionBlockEditor(el.subDrawer, 'drawer');

  el.subDrawer.addEventListener('click', e => {
    const task = getTask(ui.openTaskId);
    const sub = task?.subtasks.find(s => s.id === ui.editingSubId);
    if (!task || !sub) return;

    const actBtn = e.target.closest('[data-drawer-action]');
    if (!actBtn) return;
    const act = actBtn.dataset.drawerAction;

    if (act === 'close') {
      closeSubDrawer();
    } else if (act === 'open-tag-input') {
      ui.addingDrawerTag = true;
      renderSubDrawer();
      document.getElementById('drawerNewTagInput')?.focus();
    } else if (act === 'add-tag') {
      addDrawerTag();
    } else if (act === 'open-tag-color') {
      const tag = actBtn.dataset.tag;
      if (!tag) return;
      ui.tagColorPicker = ui.tagColorPicker?.scope === 'drawer' && ui.tagColorPicker.tag === tag
        ? null
        : { scope: 'drawer', tag };
      renderSubDrawer();
    } else if (act === 'remove-tag') {
      e.stopPropagation();
      const tag = actBtn.dataset.tag;
      sub.tags = (sub.tags || []).filter(t => t !== tag);
      if (ui.tagColorPicker?.tag === tag) ui.tagColorPicker = null;
      save();
      renderAll();
    } else if (act === 'ask-delete') {
      openConfirmModal(
        'Excluir subtarefa?',
        `Tem certeza que deseja excluir "${sub.title}"?`,
        () => {
          task.subtasks = task.subtasks.filter(s => s.id !== sub.id);
          ui.editingSubId = null;
          syncTaskCompletionFromSubtasks(task);
          save();
          renderAll();
        }
      );
    }
  });

  el.subDrawer.addEventListener('input', e => {
    const task = getTask(ui.openTaskId);
    const sub = task?.subtasks.find(s => s.id === ui.editingSubId);
    if (!task || !sub) return;
    const field = e.target.dataset.drawerEdit;
    if (field === 'title') {
      const val = e.target.value.trim();
      if (val) {
        sub.title = val;
        save();
        renderTaskPage(task);
      }
    }
  });

  el.subDrawer.addEventListener('change', e => {
    const task = getTask(ui.openTaskId);
    const sub = task?.subtasks.find(s => s.id === ui.editingSubId);
    if (!task || !sub) return;
    const field = e.target.dataset.drawerEdit;
    if (field === 'dueDate' || field === 'recurrence') {
      sub[field] = e.target.value;
      if (field === 'recurrence') {
        applyRecurrenceDueDate(sub, e.target.value);
      }
      syncTaskCompletionFromSubtasks(task);
      save();
      renderAll();
    }
  });

  el.subDrawer.addEventListener('keydown', e => {
    if (e.target.id === 'drawerNewTagInput') {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        addDrawerTag(e.key === ',');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        ui.addingDrawerTag = false;
        renderSubDrawer();
      }
    }
  });

  el.subDrawer.addEventListener('focusout', e => {
    if (e.target.id === 'drawerNewTagInput' && ui.addingDrawerTag && !committingDrawerTag) {
      addDrawerTag(false);
    }
  });

  el.taskPageView.addEventListener('paste', handleRichPaste);
  el.subDrawer.addEventListener('paste', handleRichPaste);

  // Floating Selection Formatting Toolbar (Notion Style)
  const fmtState = {
    activeEditor: null,
    savedRange: null
  };

  function initFormatColorPickers() {
    el.fmtTextColors.innerHTML = FMT_COLORS.map(c => `
      <button
        type="button"
        class="fmt-color-chip"
        data-fmt-fg="${c.key}"
        style="color:${c.fg}"
        title="Texto: ${c.label}"
        aria-label="Cor do texto ${c.label}"
      >A</button>
    `).join('');

    el.fmtBgColors.innerHTML = FMT_COLORS.map(c => `
      <button
        type="button"
        class="fmt-color-chip"
        data-fmt-bg="${c.key}"
        style="background:${c.key === 'default' ? 'var(--bg-input)' : c.bg}"
        title="Fundo: ${c.label}"
        aria-label="Cor de fundo ${c.label}"
      >${c.key === 'default' ? '×' : ''}</button>
    `).join('');
  }

  function hideFormatToolbar() {
    el.formatToolbar.hidden = true;
    el.fmtColorPanel.hidden = true;
    el.fmtLinkPanel.hidden = true;
  }

  function getActiveRichSelection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    if (!range.toString().trim()) return null;
    const node = range.commonAncestorContainer;
    const elem = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    const editor = elem?.closest('.rich-notes[contenteditable="true"]');
    if (!editor) return null;
    return { sel, range, editor, elem };
  }

  function updateFormatActiveButtons(elem) {
    const states = {
      bold: false,
      italic: false,
      underline: false,
      strikeThrough: false,
      code: Boolean(elem?.closest('code.inline-code'))
    };
    try {
      states.bold = document.queryCommandState('bold');
      states.italic = document.queryCommandState('italic');
      states.underline = document.queryCommandState('underline');
      states.strikeThrough = document.queryCommandState('strikeThrough');
    } catch { /* ignore */ }

    el.formatToolbar.querySelectorAll('.fmt-btn[data-fmt]').forEach(btn => {
      const cmd = btn.dataset.fmt;
      if (cmd in states) {
        btn.classList.toggle('active', states[cmd]);
      }
    });
  }

  function showFormatToolbarForSelection() {
    if (!el.fmtLinkPanel.hidden && document.activeElement === el.fmtLinkInput) return;
    const info = getActiveRichSelection();
    if (!info) {
      hideFormatToolbar();
      return;
    }

    fmtState.activeEditor = info.editor;
    fmtState.savedRange = info.range.cloneRange();
    updateFormatActiveButtons(info.elem);

    const rect = info.range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      hideFormatToolbar();
      return;
    }

    el.formatToolbar.hidden = false;
    const tbRect = el.formatToolbar.getBoundingClientRect();
    let left = rect.left + rect.width / 2 - tbRect.width / 2;
    let top = rect.top - tbRect.height - 10;

    left = Math.max(10, Math.min(left, window.innerWidth - tbRect.width - 10));
    if (top < 10) {
      top = rect.bottom + 10;
    }

    el.formatToolbar.style.left = `${Math.round(left)}px`;
    el.formatToolbar.style.top = `${Math.round(top)}px`;
  }

  function restoreSavedSelection() {
    if (!fmtState.savedRange) return false;
    const sel = window.getSelection();
    if (!sel) return false;
    sel.removeAllRanges();
    sel.addRange(fmtState.savedRange);
    return true;
  }

  function notifyEditorChanged() {
    if (fmtState.activeEditor) {
      fmtState.activeEditor.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function unwrapElement(elToUnwrap) {
    const parent = elToUnwrap.parentNode;
    if (!parent) return;
    while (elToUnwrap.firstChild) {
      parent.insertBefore(elToUnwrap.firstChild, elToUnwrap);
    }
    parent.removeChild(elToUnwrap);
  }

  function wrapSelectionWithElement(tagName, setupFn) {
    const info = getActiveRichSelection();
    if (!info) return null;
    const { sel, range } = info;
    const wrapper = document.createElement(tagName);
    if (setupFn) setupFn(wrapper);
    const fragment = range.extractContents();
    wrapper.appendChild(fragment);
    range.insertNode(wrapper);
    const newRange = document.createRange();
    newRange.selectNodeContents(wrapper);
    sel.removeAllRanges();
    sel.addRange(newRange);
    fmtState.savedRange = newRange.cloneRange();
    return wrapper;
  }

  function toggleInlineCode() {
    const info = getActiveRichSelection();
    if (!info) return;
    const existingCode = info.elem?.closest('code.inline-code');
    if (existingCode && info.editor.contains(existingCode)) {
      const textNode = document.createTextNode(existingCode.textContent || '');
      existingCode.replaceWith(textNode);
      const r = document.createRange();
      r.selectNodeContents(textNode);
      info.sel.removeAllRanges();
      info.sel.addRange(r);
      fmtState.savedRange = r.cloneRange();
    } else {
      wrapSelectionWithElement('code', elCode => {
        elCode.classList.add('inline-code');
      });
    }
    notifyEditorChanged();
    showFormatToolbarForSelection();
  }

  function applyColorFormat(attr, colorKey) {
    const info = getActiveRichSelection();
    if (!info) return;
    const existing = info.elem?.closest(`span[${attr}]`);
    if (colorKey === 'default') {
      if (existing && info.editor.contains(existing)) {
        existing.removeAttribute(attr);
        if (!existing.getAttribute('data-fg') && !existing.getAttribute('data-bg')) {
          unwrapElement(existing);
        }
      }
    } else if (existing && info.editor.contains(existing) && existing.textContent === info.range.toString()) {
      existing.setAttribute(attr, colorKey);
    } else {
      wrapSelectionWithElement('span', span => {
        span.setAttribute(attr, colorKey);
      });
    }
    notifyEditorChanged();
    el.fmtColorPanel.hidden = true;
    showFormatToolbarForSelection();
  }

  function clearSelectionFormat() {
    const info = getActiveRichSelection();
    if (!info) return;
    const plain = info.range.toString();
    const textNode = document.createTextNode(plain);
    info.range.deleteContents();
    info.range.insertNode(textNode);
    const r = document.createRange();
    r.selectNodeContents(textNode);
    info.sel.removeAllRanges();
    info.sel.addRange(r);
    fmtState.savedRange = r.cloneRange();
    notifyEditorChanged();
    showFormatToolbarForSelection();
  }

  function applyFormatLink() {
    let url = el.fmtLinkInput.value.trim();
    if (!url) {
      el.fmtLinkPanel.hidden = true;
      return;
    }
    if (!/^(https?:|mailto:)/i.test(url)) {
      url = `https://${url}`;
    }
    if (restoreSavedSelection()) {
      wrapSelectionWithElement('a', a => {
        a.setAttribute('href', url);
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
      });
      notifyEditorChanged();
    }
    el.fmtLinkInput.value = '';
    el.fmtLinkPanel.hidden = true;
    hideFormatToolbar();
  }

  el.formatToolbar.addEventListener('mousedown', e => {
    if (e.target !== el.fmtLinkInput) {
      e.preventDefault();
    }
  });

  el.formatToolbar.addEventListener('click', e => {
    const fgBtn = e.target.closest('[data-fmt-fg]');
    if (fgBtn) {
      applyColorFormat('data-fg', fgBtn.dataset.fmtFg);
      return;
    }

    const bgBtn = e.target.closest('[data-fmt-bg]');
    if (bgBtn) {
      applyColorFormat('data-bg', bgBtn.dataset.fmtBg);
      return;
    }

    const btn = e.target.closest('[data-fmt]');
    if (!btn) return;
    const cmd = btn.dataset.fmt;

    if (cmd === 'toggle-color') {
      el.fmtLinkPanel.hidden = true;
      el.fmtColorPanel.hidden = !el.fmtColorPanel.hidden;
    } else if (cmd === 'toggle-link') {
      el.fmtColorPanel.hidden = true;
      el.fmtLinkPanel.hidden = !el.fmtLinkPanel.hidden;
      if (!el.fmtLinkPanel.hidden) {
        el.fmtLinkInput.value = '';
        setTimeout(() => el.fmtLinkInput.focus(), 10);
      }
    } else if (cmd === 'code') {
      toggleInlineCode();
    } else if (cmd === 'clear') {
      clearSelectionFormat();
    } else {
      document.execCommand(cmd, false);
      notifyEditorChanged();
      showFormatToolbarForSelection();
    }
  });

  el.fmtLinkApply.addEventListener('click', applyFormatLink);
  el.fmtLinkInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyFormatLink();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      el.fmtLinkPanel.hidden = true;
    }
  });

  document.addEventListener('selectionchange', () => {
    setTimeout(showFormatToolbarForSelection, 0);
  });

  document.addEventListener('mousedown', e => {
    if (!el.formatToolbar.hidden && !e.target.closest('#formatToolbar') && !e.target.closest('.rich-notes')) {
      hideFormatToolbar();
    }
  });

  initFormatColorPickers();

  // Custom Calendar & Multi-Day / Weekday Picker Engine
  function getCalendarContext(target) {
    if (target === 'new-task') {
      return {
        allowMulti: false,
        dates: ui.newTaskDue ? [ui.newTaskDue] : [],
        repeatDays: [],
        apply: ({ dates }) => {
          ui.newTaskDue = dates[0] || '';
          renderHeader();
        }
      };
    }
    if (target === 'task-page') {
      const task = getTask(ui.openTaskId);
      if (!task) return null;
      return {
        allowMulti: false,
        dates: task.dueDate ? [task.dueDate] : [],
        repeatDays: [],
        apply: ({ dates }) => {
          task.dueDate = dates[0] || '';
          save();
          renderAll();
        }
      };
    }
    if (target === 'new-sub') {
      const all = [...new Set([ui.newSubDue, ...ui.newSubDates].filter(Boolean))].sort();
      return {
        allowMulti: true,
        dates: all,
        repeatDays: [...ui.newSubRepeatDays],
        apply: ({ dates, repeatDays }) => {
          const sorted = [...new Set(dates.filter(Boolean))].sort();
          ui.newSubDue = sorted[0] || '';
          ui.newSubDates = sorted.slice(1);
          ui.newSubRepeatDays = [...repeatDays].sort((a, b) => a - b);
          const btn = document.getElementById('pageNewSubDueBtn');
          if (btn) {
            btn.classList.toggle('has-value', Boolean(ui.newSubDue || ui.newSubDates.length || ui.newSubRepeatDays.length));
            const span = btn.querySelector('span');
            if (span) span.textContent = formatDateTriggerText(ui.newSubDue, ui.newSubDates, ui.newSubRepeatDays, 'Escolher dias');
          }
          const recSel = document.getElementById('pageNewSubRecurrence');
          if (recSel) {
            if (ui.newSubRepeatDays.length > 0) {
              recSel.innerHTML = recurrenceOptionsHtml('custom_days');
              recSel.value = 'custom_days';
            } else if (recSel.value === 'custom_days') {
              recSel.innerHTML = recurrenceOptionsHtml('none');
              recSel.value = 'none';
            }
          }
        }
      };
    }
    if (target === 'drawer-sub') {
      const task = getTask(ui.openTaskId);
      const sub = task?.subtasks.find(s => s.id === ui.editingSubId);
      if (!task || !sub) return null;
      const all = [...new Set([sub.dueDate, ...(sub.scheduledDates || [])].filter(Boolean))].sort();
      return {
        allowMulti: true,
        dates: all,
        repeatDays: sub.recurrence === 'custom_days' ? [...(sub.repeatDays || [])] : [],
        apply: ({ dates, repeatDays }) => {
          const sorted = [...new Set(dates.filter(Boolean))].sort();
          sub.dueDate = sorted[0] || '';
          sub.scheduledDates = sorted.slice(1);
          const cleanDays = [...new Set(repeatDays.map(Number).filter(n => n >= 0 && n <= 6))].sort((a, b) => a - b);
          if (cleanDays.length > 0) {
            sub.repeatDays = cleanDays;
            sub.recurrence = 'custom_days';
            applyRecurrenceDueDate(sub, 'custom_days');
          } else if (sub.recurrence === 'custom_days') {
            sub.repeatDays = [];
            sub.recurrence = 'none';
          }
          syncTaskCompletionFromSubtasks(task);
          save();
          renderAll();
        }
      };
    }
    return null;
  }

  function closeCalendar() {
    ui.calendar = null;
    el.calendarPortal.hidden = true;
    el.calendarPortal.innerHTML = '';
  }

  function positionCalendarPortal(anchorEl) {
    let targetEl = anchorEl;
    if ((!targetEl || !targetEl.isConnected) && ui.calendar?.target) {
      targetEl = document.querySelector(`[data-open-cal="${ui.calendar.target}"]`);
      if (targetEl) ui.calendar.anchorEl = targetEl;
    }
    if (!targetEl) return;
    const anchorRect = targetEl.getBoundingClientRect();
    const calRect = el.calendarPortal.getBoundingClientRect();
    const margin = 10;

    let left = anchorRect.left;
    if (left + calRect.width > window.innerWidth - margin) {
      left = window.innerWidth - calRect.width - margin;
    }
    left = Math.max(margin, left);

    let top = anchorRect.bottom + 6;
    if (top + calRect.height > window.innerHeight - margin) {
      const aboveTop = anchorRect.top - calRect.height - 6;
      top = aboveTop >= margin ? aboveTop : Math.max(margin, window.innerHeight - calRect.height - margin);
    }

    el.calendarPortal.style.left = `${Math.round(left)}px`;
    el.calendarPortal.style.top = `${Math.round(top)}px`;
  }

  function renderCalendarPortal() {
    if (!ui.calendar) {
      el.calendarPortal.hidden = true;
      return;
    }
    const ctx = getCalendarContext(ui.calendar.target);
    if (!ctx) {
      closeCalendar();
      return;
    }

    const { year, month } = ui.calendar;
    const today = todayISO();
    const selectedSet = new Set(ctx.dates);
    const repeatSet = new Set(ctx.repeatDays);

    const firstOfMonth = new Date(year, month, 1);
    const startWeekday = firstOfMonth.getDay();
    const gridStart = new Date(year, month, 1 - startWeekday);

    const dayCells = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const iso = formatISO(d);
      const isOutside = d.getMonth() !== month;
      const isToday = iso === today;
      const isSelected = selectedSet.has(iso);
      const isRepeatMatch = !isSelected && repeatSet.has(d.getDay()) && iso >= today;
      dayCells.push(`<button
        type="button"
        class="cal-day ${isOutside ? 'is-outside' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${isRepeatMatch ? 'is-repeat-match' : ''}"
        data-cal-day="${iso}"
        ${ctx.allowMulti ? 'title="Segure Ctrl para selecionar vários dias"' : ''}
      >${d.getDate()}</button>`);
    }

    const summaryText = formatDateTriggerText(ctx.dates[0] || '', ctx.dates.slice(1), ctx.repeatDays, 'Nenhuma data');

    const subtaskControlsHtml = ctx.allowMulti ? `
      <div class="cal-section">
        <span class="cal-section-label">Repetir nos dias da semana</span>
        <div class="cal-weekday-pills">
          ${WEEKDAY_LETTERS.map((letter, idx) => `
            <button
              type="button"
              class="cal-wd-pill ${repeatSet.has(idx) ? 'active' : ''}"
              data-cal-weekday="${idx}"
              title="${WEEKDAY_SHORT[idx]}"
              aria-label="${WEEKDAY_SHORT[idx]}"
            >${letter}</button>
          `).join('')}
        </div>
      </div>
    ` : '';

    el.calendarPortal.innerHTML = `
      <div class="cal-quick-row">
        <button type="button" class="cal-quick-btn" data-cal-quick="today">Hoje</button>
        <button type="button" class="cal-quick-btn" data-cal-quick="tomorrow">Amanhã</button>
        <button type="button" class="cal-quick-btn clear-btn" data-cal-quick="clear">Limpar</button>
      </div>

      <div class="cal-month-nav">
        <button type="button" class="cal-nav-btn" data-cal-nav="prev" aria-label="Mês anterior">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M10 3.5L5.5 8L10 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <span class="cal-month-title">${MONTH_NAMES[month]} ${year}</span>
        <button type="button" class="cal-nav-btn" data-cal-nav="next" aria-label="Próximo mês">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path d="M6 3.5L10.5 8L6 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>

      <div class="cal-weekdays-head">
        ${WEEKDAY_LETTERS.map(l => `<span>${l}</span>`).join('')}
      </div>

      <div class="cal-grid">
        ${dayCells.join('')}
      </div>

      ${subtaskControlsHtml}

      <div class="cal-footer">
        <span class="cal-summary">${escapeHtml(summaryText)}</span>
        <button type="button" class="cal-done-btn" data-cal-close>Concluir</button>
      </div>
    `;

    el.calendarPortal.hidden = false;
    positionCalendarPortal(ui.calendar.anchorEl);
  }

  function openCalendar(target, anchorEl) {
    if (ui.calendar?.target === target) {
      closeCalendar();
      return;
    }
    const ctx = getCalendarContext(target);
    if (!ctx) return;
    const refDate = ctx.dates[0] ? parseISODate(ctx.dates[0]) : new Date();
    ui.calendar = {
      target,
      year: refDate.getFullYear(),
      month: refDate.getMonth(),
      anchorEl
    };
    renderCalendarPortal();
  }

  document.addEventListener('click', e => {
    const calBtn = e.target.closest('[data-open-cal]');
    if (calBtn) {
      e.stopPropagation();
      openCalendar(calBtn.dataset.openCal, calBtn);
    }
  });

  document.addEventListener('mousedown', e => {
    if (ui.calendar && !e.target.closest('#calendarPortal') && !e.target.closest('[data-open-cal]')) {
      closeCalendar();
    }
  });

  el.calendarPortal.addEventListener('click', e => {
    if (!ui.calendar) return;
    const ctx = getCalendarContext(ui.calendar.target);
    if (!ctx) {
      closeCalendar();
      return;
    }

    if (e.target.closest('[data-cal-close]')) {
      closeCalendar();
      return;
    }

    const navBtn = e.target.closest('[data-cal-nav]');
    if (navBtn) {
      const dir = navBtn.dataset.calNav === 'next' ? 1 : -1;
      const d = new Date(ui.calendar.year, ui.calendar.month + dir, 1);
      ui.calendar.year = d.getFullYear();
      ui.calendar.month = d.getMonth();
      renderCalendarPortal();
      return;
    }

    const quickBtn = e.target.closest('[data-cal-quick]');
    if (quickBtn) {
      const q = quickBtn.dataset.calQuick;
      if (q === 'clear') {
        ctx.apply({ dates: [], repeatDays: [] });
        closeCalendar();
      } else {
        const iso = q === 'today' ? todayISO() : offsetISO(1);
        const d = parseISODate(iso);
        ui.calendar.year = d.getFullYear();
        ui.calendar.month = d.getMonth();
        if (ctx.allowMulti && (e.ctrlKey || e.metaKey)) {
          const nextDates = ctx.dates.includes(iso)
            ? ctx.dates.filter(day => day !== iso)
            : [...ctx.dates, iso].sort();
          ctx.apply({ dates: nextDates, repeatDays: [] });
          renderCalendarPortal();
        } else {
          ctx.apply({ dates: [iso], repeatDays: ctx.repeatDays });
          closeCalendar();
        }
      }
      return;
    }

    const wdBtn = e.target.closest('[data-cal-weekday]');
    if (wdBtn) {
      const wd = Number(wdBtn.dataset.calWeekday);
      const nextDays = ctx.repeatDays.includes(wd)
        ? ctx.repeatDays.filter(d => d !== wd)
        : [...ctx.repeatDays, wd].sort((a, b) => a - b);
      let nextDates = ctx.dates;
      if (nextDays.length > 0) {
        const defaultDate = getDefaultDueDateForRecurrence('custom_days', nextDays);
        nextDates = [defaultDate];
      }
      ctx.apply({ dates: nextDates, repeatDays: nextDays });
      renderCalendarPortal();
      return;
    }

    const dayBtn = e.target.closest('[data-cal-day]');
    if (dayBtn) {
      const iso = dayBtn.dataset.calDay;
      if (ctx.allowMulti && (e.ctrlKey || e.metaKey)) {
        const nextDates = ctx.dates.includes(iso)
          ? ctx.dates.filter(d => d !== iso)
          : [...ctx.dates, iso].sort();
        ctx.apply({ dates: nextDates, repeatDays: [] });
        renderCalendarPortal();
      } else {
        ctx.apply({ dates: [iso], repeatDays: ctx.repeatDays });
        if (!ctx.allowMulti) {
          closeCalendar();
        } else {
          renderCalendarPortal();
        }
      }
    }
  });

  // Add Subtask Modal Events
  let addSubBackdropCalWasOpen = false;
  el.addSubModalOverlay.addEventListener('mousedown', e => {
    addSubBackdropCalWasOpen = e.target === el.addSubModalOverlay && Boolean(ui.calendar);
  });
  el.addSubModalOverlay.addEventListener('click', e => {
    if (e.target === el.addSubModalOverlay) {
      if (addSubBackdropCalWasOpen) {
        addSubBackdropCalWasOpen = false;
        return;
      }
      closeAddSubModal();
    }
  });
  el.btnAddSubClose.addEventListener('click', closeAddSubModal);
  el.btnAddSubCancel.addEventListener('click', closeAddSubModal);
  el.addSubModalForm.addEventListener('submit', e => {
    e.preventDefault();
    submitPageNewSubtask();
  });
  el.pageNewSubRecurrence.addEventListener('change', () => {
    if (el.pageNewSubRecurrence.value !== 'custom_days' && ui.newSubRepeatDays.length > 0) {
      ui.newSubRepeatDays = [];
      el.pageNewSubDueBtn.classList.toggle('has-value', Boolean(ui.newSubDue || ui.newSubDates.length));
      const span = el.pageNewSubDueBtn.querySelector('span');
      if (span) span.textContent = formatDateTriggerText(ui.newSubDue, ui.newSubDates, ui.newSubRepeatDays, 'Escolher dias');
    }
  });

  // Centered Confirm Modal Events
  el.btnConfirmCancel.addEventListener('click', closeConfirmModal);
  el.confirmModalOverlay.addEventListener('click', e => {
    if (e.target === el.confirmModalOverlay) closeConfirmModal();
  });
  el.btnConfirmOk.addEventListener('click', () => {
    const fn = ui.pendingConfirm;
    closeConfirmModal();
    if (fn) fn();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (ui.calendar) {
        closeCalendar();
        return;
      }
      if (!el.formatToolbar.hidden) {
        hideFormatToolbar();
        return;
      }
      if (!el.confirmModalOverlay.hidden) {
        closeConfirmModal();
        return;
      }
      if (!el.addSubModalOverlay.hidden) {
        closeAddSubModal();
        return;
      }
      if (ui.openTaskId) {
        if (ui.tagColorPicker) {
          ui.tagColorPicker = null;
          renderAll();
          return;
        }
        if (ui.blockMenu) {
          closeBlockMenu();
          return;
        }
        if (ui.editingSubId) {
          closeSubDrawer();
          return;
        }
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) {
          document.activeElement.blur();
        } else if (ui.openSubId) {
          closeSubPage();
        } else {
          closeTaskPage();
        }
      }
    }
  });

  renderAll();
})();
