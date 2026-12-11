((root) => {
  'use strict';
  const NT = root.NT || (root.NT = {});

  const STORAGE_KEY = 'notetask_v1';
  const LEGACY_STORAGE_KEY = 'planner_simple_v1';
  const IDB_NAME = 'notetask_db';
  const IDB_STORE = 'state_store';
  const IDB_KEY = 'primary_state';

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

  const PRIORITIES = {
    none: { label: 'Sem prioridade', weight: 0 },
    low: { label: 'Baixa', weight: 1 },
    medium: { label: 'Média', weight: 2 },
    high: { label: 'Alta', weight: 3 }
  };

  const SORT_MODES = {
    manual: 'Ordem manual',
    dueDate: 'Prazo mais próximo',
    priority: 'Maior prioridade',
    createdAt: 'Mais recentes'
  };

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

  const ALLOWED_TAGS = new Set([
    'P', 'BR', 'DIV', 'SPAN', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL',
    'CODE', 'PRE', 'BLOCKQUOTE', 'HR', 'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'A',
    'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD'
  ]);

  const DROP_CONTENT_TAGS = new Set([
    'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'META', 'LINK', 'TITLE', 'HEAD', 'XML', 'SVG', 'MATH'
  ]);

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
  const VALID_BLOCK_TYPES = new Set([
    'text', 'h1', 'h2', 'h3', 'bullet', 'numbered', 'todo',
    'toggle', 'toggle_h1', 'toggle_h2', 'toggle_h3',
    'code', 'quote', 'callout', 'copy', 'divider'
  ]);

  const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  const constants = {
    STORAGE_KEY,
    LEGACY_STORAGE_KEY,
    IDB_NAME,
    IDB_STORE,
    IDB_KEY,
    TAG_COLORS,
    PRIORITIES,
    SORT_MODES,
    RECURRENCES,
    WEEKDAY_SHORT,
    WEEKDAY_LETTERS,
    MONTH_NAMES,
    RECURRENCE_WEEKDAYS,
    VIEW_LABELS,
    SUBTASK_FILTERS,
    ALLOWED_TAGS,
    DROP_CONTENT_TAGS,
    FMT_COLORS,
    VALID_FMT_COLOR_KEYS,
    BLOCK_TYPES_CATALOG,
    TOGGLE_BLOCK_TYPES,
    VALID_BLOCK_TYPES,
    ISO_DATE_RE
  };

  NT.constants = constants;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = constants;
  }
})(typeof window !== 'undefined' ? window : globalThis);
