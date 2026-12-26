import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { review } from '../scripts/guard.mjs';

const existing = 'tests/gameplay.test.mjs';
const before = readFileSync(existing, 'utf8');
const asks = (path, old, after) => review([{ path, before: old, after }]).length > 0;
const edited = (from, to) => {
  assert(before.includes(from));
  return asks(existing, before, before.replace(from, to));
};

test('New tests and game code need no approval', () => {
  assert(!asks('tests/another.test.mjs', null, 'anything'));
  assert(!asks('tests/browser/another.test.mjs', null, 'anything'));
  assert(!asks('src/partida/partida.ts', 'old', 'new'));
  assert(!asks('src/partida/partida.ts', 'old', null));
  assert(!asks(existing, before, '// A comment\n' + before.replaceAll('  ', '\t')));
  assert(!asks('scripts/check-partida.mjs', 'old', 'new'));
});

test('Changing an existing check needs approval', () => {
  assert(edited('assert.equal(session.enemy.health, 80);', 'assert(session.enemy.health < 100);'));
  assert(edited("test('A solid wall", "test.skip('A solid wall"));
  assert(edited("import test from 'node:test';", "import test from 'node:test';\nimport './quit.mjs';"));
  assert(edited("import test from 'node:test';", "import test from 'node:test';\nconst stop = process.exit(0);"));
  assert(asks(existing, before, null));
  assert(asks(existing, before, 'not JavaScript('));
  assert(asks('scripts/check-partida.mjs', 'old', null));
  assert(asks('scripts/guard.mjs', 'old()', 'now()'));
});

test('Changing how the checks run needs approval', () => {
  for (const path of ['.github/workflows/new.yml', 'tsconfig.json', '.npmrc', 'vite.config.ts', 'vite.config.js']) {
    assert(asks(path, null, 'anything'), path);
    assert(asks(path, 'anything', null), path);
  }
  const scripts = { test: "node --test 'tests/*.test.mjs'", dev: 'vite' };
  const changed = (change) => asks('package.json', JSON.stringify({ scripts }), JSON.stringify({ scripts: { ...scripts, ...change } }));
  assert(!changed({ dev: 'vite --host', 'test:new': 'node new.mjs' }));
  assert(changed({ test: scripts.test + ' && true || true' }));
  assert(changed({ test: undefined }));
  assert(changed({ pretest: 'exit 0' }));
  assert(changed({ prepare: 'node empty.mjs' }));
  assert(changed({ postinstall: 'node empty.mjs' }));
  assert(asks('package.json', JSON.stringify({ scripts }), 'not JSON'));
});
