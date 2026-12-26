import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { review } from '../scripts/guard.mjs';

const path = 'tests/gameplay.test.mjs';
const before = readFileSync(path, 'utf8');
const asks = (after, file = path, old = before) => review([{ path: file, before: old, after }]).length > 0;

test('Adding tests and refactoring the game need no approval', () => {
  assert(!asks(before + "\nconst far = 40;\ntest('Another scenario', () => { assert(far); });"));
  assert(!asks("import './new.test.mjs';\n" + before));
  assert(!asks('// A comment\n' + before.replaceAll('  ', '\t')));
  assert(!asks('anything', 'tests/new.test.mjs', null));
  assert(!asks('anything', 'src/partida/partida.ts'));
  assert(!asks(null, 'src/partida/partida.ts'));
});

test('Weakening an existing test needs approval', () => {
  const loosen = (from, to) => {
    assert(before.includes(from));
    return before.replace(from, to);
  };
  assert(asks(loosen('assert.equal(session.enemy.health, 80);', 'assert(session.enemy.health < 100);')));
  assert(asks(loosen("test('A solid wall", "test.skip('A solid wall")));
  assert(asks(before.slice(0, before.lastIndexOf('\ntest('))));
  assert(asks(null));
  assert(asks('process.exit(0);\n' + before));
  assert(asks("test('Nothing', { only: true }, () => {});\n" + before));
  assert(asks(before + '\nfunction assert() {}'));
  assert(asks('not JavaScript('));
});

test('The runner, the workflows and the guard need approval', () => {
  for (const file of ['.github/workflows/gameplay.yml', 'scripts/guard.mjs', 'tsconfig.json']) {
    assert(asks('anything', file));
    assert(asks(null, file));
  }
  assert(asks('name: New', '.github/workflows/new.yml', null));
  const manifest = (scripts) => JSON.stringify({ scripts });
  const old = manifest({ test: 'node tests/run.mjs', dev: 'vite' });
  const changed = (scripts) => asks(manifest(scripts), 'package.json', old);
  assert(!changed({ test: 'node tests/run.mjs && node tests/more.mjs', dev: 'vite --host', 'test:new': 'node new.mjs' }));
  assert(changed({ test: 'node tests/run.mjs || true', dev: 'vite' }));
  assert(changed({ dev: 'vite' }));
  assert(changed({ test: 'node tests/run.mjs', pretest: 'exit 0', dev: 'vite' }));
});
