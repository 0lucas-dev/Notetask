const test = require('node:test');
const assert = require('node:assert/strict');
const md = require('../js/markdown.js');

test('detectBlockShortcut recognizes Notion-style markdown triggers', () => {
  assert.deepEqual(md.detectBlockShortcut('# Título'), { type: 'h1', done: undefined, restText: 'Título' });
  assert.deepEqual(md.detectBlockShortcut('## Subtítulo'), { type: 'h2', done: undefined, restText: 'Subtítulo' });
  assert.deepEqual(md.detectBlockShortcut('### Seção'), { type: 'h3', done: undefined, restText: 'Seção' });
  assert.deepEqual(md.detectBlockShortcut('- Item'), { type: 'bullet', done: undefined, restText: 'Item' });
  assert.deepEqual(md.detectBlockShortcut('1. Primeiro'), { type: 'numbered', done: undefined, restText: 'Primeiro' });
  assert.deepEqual(md.detectBlockShortcut('[] Fazer café'), { type: 'todo', done: false, restText: 'Fazer café' });
  assert.deepEqual(md.detectBlockShortcut('[x] Feito'), { type: 'todo', done: true, restText: 'Feito' });
  assert.deepEqual(md.detectBlockShortcut('> Citação'), { type: 'quote', done: undefined, restText: 'Citação' });
  assert.deepEqual(md.detectBlockShortcut('---'), { type: 'divider', restText: '' });
  assert.deepEqual(md.detectBlockShortcut('```'), { type: 'code', restText: '' });
  assert.equal(md.detectBlockShortcut('Texto normal'), null);
});

test('exportTaskToMarkdown formats metadata, subtasks and blocks cleanly', () => {
  const task = {
    title: 'Lançar v2',
    done: false,
    priority: 'high',
    dueDate: '2026-12-15',
    recurrence: 'weekly',
    tags: ['Produto', 'Dev'],
    subtasks: [
      { title: 'Rodar testes', done: true, dueDate: '2026-12-11', recurrence: 'none', tags: [], blocks: [] },
      { title: 'Publicar', done: false, dueDate: '2026-12-15', recurrence: 'none', tags: ['Release'], blocks: [] }
    ],
    blocks: [
      { type: 'h2', html: 'Checklist final' },
      { type: 'todo', done: true, html: 'Validar <strong>backup</strong>' },
      { type: 'bullet', html: 'Verificar <a href="https://example.com">docs</a>' },
      { type: 'divider', html: '' }
    ]
  };

  const out = md.exportTaskToMarkdown(task, 'Trabalho');
  assert.ok(out.includes('# Lançar v2'));
  assert.ok(out.includes('**Página:** Trabalho'));
  assert.ok(out.includes('**Prioridade:** Alta'));
  assert.ok(out.includes('- [x] Rodar testes'));
  assert.ok(out.includes('- [ ] Publicar'));
  assert.ok(out.includes('## Checklist final'));
  assert.ok(out.includes('- [x] Validar **backup**'));
  assert.ok(out.includes('- Verificar [docs](https://example.com)'));
  assert.ok(out.includes('---'));
});
