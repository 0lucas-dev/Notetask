const test = require('node:test');
const assert = require('node:assert/strict');
const storage = require('../js/storage.js');

test('parseImportedBackup accepts wrapped Notetask v2 backup and raw state format', () => {
  const wrapped = JSON.stringify({
    app: 'Notetask',
    version: 2,
    data: { pages: [{ id: 'p1', name: 'Geral' }], tasks: [{ id: 't1', title: 'Teste' }] }
  });
  const parsedWrapped = storage.parseImportedBackup(wrapped);
  assert.equal(parsedWrapped.tasks.length, 1);
  assert.equal(parsedWrapped.tasks[0].title, 'Teste');

  const rawState = JSON.stringify({
    pages: [{ id: 'p1', name: 'Geral' }],
    tasks: []
  });
  const parsedRaw = storage.parseImportedBackup(rawState);
  assert.deepEqual(parsedRaw.tasks, []);
});

test('parseImportedBackup rejects invalid JSON or missing tasks array', () => {
  assert.throws(() => storage.parseImportedBackup('not-json'));
  assert.throws(() => storage.parseImportedBackup(JSON.stringify({ hello: 'world' })));
});
