// Rule 8 of docs/architecture.md: time and chance come from outside. The rules take chance from match.random and never read a clock.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Visitor } from 'vite';
import { rules, tree } from './rules-code.mjs';

const CLOCKS = ['Date', 'performance', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'crypto', 'Temporal'];

test('The rules do not make their own chance or read a clock', async () => {
  const files = await rules();
  assert(files.includes('src/partida/bots.ts'), 'The files of the rules were not found');
  const own = [];
  for (const file of files) {
    const { program, line } = await tree(file);
    const found = new Set();
    // Math is only for its functions by name, such as Math.sin. In any other way it could carry its chance under another name.
    const known = new Set();
    new Visitor({
      MemberExpression: ({ computed, object, property }) => object.name === 'Math' && !computed && property.name !== 'random' && known.add(object.start),
      Identifier: ({ name, start }) => (CLOCKS.includes(name) || (name === 'Math' && !known.has(start))) && found.add(name),
    }).visit(program);
    own.push(...[...found].map((name) => (name === 'Math' ? `${file} chance of Math` : `${file}:${line(name)} ${name}`)));
  }
  assert.deepEqual(own, []);
});
