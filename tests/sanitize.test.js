const test = require('node:test');
const assert = require('node:assert/strict');
const sanitize = require('../js/sanitize.js');

test('sanitizeRichHtml strips script, iframe, svg and event handlers', () => {
  const dirty = '<p onclick="alert(1)">Olá</p><script>alert("xss")</script><iframe src="https://evil.com"></iframe><svg onload="alert(2)"></svg><strong>Seguro</strong>';
  const clean = sanitize.sanitizeRichHtml(dirty);
  assert.equal(clean.includes('<script'), false);
  assert.equal(clean.includes('<iframe'), false);
  assert.equal(clean.includes('<svg'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('alert('), false);
  assert.equal(clean, '<p>Olá</p><strong>Seguro</strong>');
});

test('sanitizeRichHtml blocks javascript: links and enforces safe rel/target on https links', () => {
  const xssLink = '<a href="javascript:alert(1)">Clique</a>';
  const cleanXss = sanitize.sanitizeRichHtml(xssLink);
  assert.equal(cleanXss.includes('javascript:'), false);
  assert.equal(cleanXss, '<a>Clique</a>');

  const safeLink = '<a href="https://example.com">Site</a>';
  const cleanSafe = sanitize.sanitizeRichHtml(safeLink);
  assert.equal(cleanSafe, '<a href="https://example.com" target="_blank" rel="noopener noreferrer">Site</a>');
});

test('sanitizeRichHtml preserves allowed color data attributes and rejects invalid ones', () => {
  const html = '<span data-fg="red" data-bg="sky" style="color:red">Texto</span><span data-fg="evil">Outro</span>';
  const clean = sanitize.sanitizeRichHtml(html);
  assert.equal(clean, '<span data-fg="red" data-bg="sky">Texto</span><span>Outro</span>');
});

test('tsvToHtmlTable converts pasted spreadsheet data and escapes HTML', () => {
  const tsv = 'Nome\tValor\n<script>\t100\nItem 2\t200';
  const table = sanitize.tsvToHtmlTable(tsv);
  assert.ok(table.startsWith('<table><thead><tr><th>Nome</th><th>Valor</th></tr></thead><tbody>'));
  assert.equal(table.includes('&lt;script&gt;'), true);
  assert.equal(table.includes('<script>'), false);
  assert.equal(sanitize.tsvToHtmlTable('Texto sem tabs'), null);
});
