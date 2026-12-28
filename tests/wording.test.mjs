// Rule 11 of docs/architecture.md: the match gives facts and the screen puts the words.
// Looks for texts that start with a capital letter in the rules. The names in datos.ts are data, and the texts of an error
// are for whoever writes the code. The reviewer watches the rest.
import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { Visitor, createServer } from 'vite';
import { rules, tree } from './rules-code.mjs';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, logLevel: 'error' });
after(() => server.close());
// The animations have names with a capital letter, and nobody reads them.
const { GAITS } = await server.ssrLoadModule('/src/partida/posture.ts');

test('The rules do not write what the player reads', async () => {
  const files = (await rules()).filter((file) => file !== 'src/partida/datos.ts');
  assert(files.includes('src/partida/modos.ts') && files.includes('src/partida/punto.ts'), 'The files of the modes were not found');
  const written = [];
  for (const file of files) {
    const { program } = await tree(file);
    const errors = [];
    const error = ({ callee, start, end }) => /^\w*Error$/.test(callee.name) && errors.push([start, end]);
    const add = (text, { start }) => {
      if (typeof text !== 'string' || !/^\p{Lu}/u.test(text) || text in GAITS) return;
      if (!errors.some(([from, to]) => from <= start && start < to)) written.push(`${file} ${text}`);
    };
    new Visitor({
      NewExpression: error,
      CallExpression: error,
      Literal: (node) => add(node.value, node),
      TemplateLiteral: (node) => add(node.quasis[0].value.cooked, node),
    }).visit(program);
  }
  assert.deepEqual([...new Set(written)], []);
});
