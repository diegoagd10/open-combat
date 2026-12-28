// Rule 10 of docs/architecture.md: no file depends on itself through others when the game runs. Imports of types alone do not count.
import assert from 'node:assert/strict';
import { globSync } from 'node:fs';
import test from 'node:test';
import { imports } from './rules-code.mjs';

function circles(found) {
  const paths = [];
  const done = new Set();
  const walk = (file, way) => {
    if (way.includes(file)) return void paths.push([...way.slice(way.indexOf(file)), file].join(' > '));
    if (done.has(file)) return;
    for (const next of found[file]) walk(next, [...way, file]);
    done.add(file);
  };
  for (const file of Object.keys(found)) walk(file, []);
  return paths;
}

test('No file depends on itself through others', async () => {
  const found = {};
  for (const file of globSync('src/**/*.ts').filter((file) => !file.endsWith('.d.ts'))) found[file] = await imports(file);
  assert(found['src/partida/main.ts'].includes('src/partida/partida.ts'), 'The imports were not read');
  assert.deepEqual(circles(found), []);
});
