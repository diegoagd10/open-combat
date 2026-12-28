// Rule 9 of docs/architecture.md: a new weapon is data, and the rules never ask for one by its name.
import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { Visitor, createServer } from 'vite';
import { arena, routes } from './game.mjs';
import { rules, tree } from './rules-code.mjs';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, logLevel: 'error' });
after(() => server.close());
const { Match } = await server.ssrLoadModule('/src/partida/partida.ts');
const { LOADOUTS, MODES, WEAPONS } = await server.ssrLoadModule('/src/partida/datos.ts');
const NAMES = Object.keys(WEAPONS);

// The names written as a text, a property or a key of a table.
async function named(names, files) {
  const found = [];
  for (const file of files) {
    const { program } = await tree(file);
    const add = (name, where) => names.includes(name) && found.push({ file, name, where });
    new Visitor({
      Literal: ({ value }) => add(value, 'text'),
      TemplateElement: ({ value }) => add(value.cooked, 'text'),
      MemberExpression: ({ computed, property }) => !computed && add(property.name, 'property'),
      Property: ({ computed, key }) => !computed && key.type === 'Identifier' && add(key.name, 'key'),
    }).visit(program);
  }
  return found.map(({ file, name }) => `${file} ${name}`);
}
const DATA = 'src/partida/datos.ts';

test('The rules do not ask for a weapon by its name', async () => {
  assert(NAMES.length >= 3);
  assert.deepEqual(await named(NAMES, (await rules()).filter((file) => file !== DATA)), [], `Put what is different about a weapon in WEAPONS, in ${DATA}`);
});

test('The rules choose the mode in one place', async () => {
  const modes = Object.keys(MODES);
  const found = await named(modes, (await rules()).filter((file) => file !== DATA));
  const chosen = found.filter((one) => one.startsWith('src/partida/partida.ts'));
  // Each class says its own name once.
  const own = found.filter((one) => !chosen.includes(one)).map((one) => one.split(' ')[1]);
  assert.equal(new Set(own).size, own.length, `The rules ask for a mode by its name: ${found}`);
});

// The same match with a weapon and with a copy of it under another name.
for (const name of NAMES) {
  test(`A copy of ${name} under another name plays the same`, () => {
    const play = () => {
      let state = 7919;
      const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
      const match = new Match(arena, routes, { random, team: 'red', weapons: LOADOUTS[0], difficulty: 'Normal', south: false, mode: 'punto', size: 4, human: false });
      const seen = [];
      let shots = 0;
      for (let i = 1; i <= 120 * 60 && match.phase !== 'over'; i++) {
        match.step();
        shots += match.events.filter(({ type, weapon }) => type === 'shot' && (weapon === name || weapon === 'copia')).length;
        match.events = [];
        if (i % 60 === 0) seen.push(JSON.stringify(match.fighters.map(({ body, look, health, lives, ammo, head }) => [body, look, health, lives, ammo, head])));
      }
      return { seen, shots };
    };
    const before = LOADOUTS.map((pair) => [...pair]);
    // Everybody carries it, so that its differences show.
    const other = NAMES.find((one) => one !== name);
    const carry = (weapon) => LOADOUTS.forEach((pair) => pair.splice(0, 2, weapon, other));
    try {
      carry(name);
      const original = play();
      WEAPONS.copia = WEAPONS[name];
      carry('copia');
      const copy = play();
      assert(original.shots > 10, `Only ${original.shots} shots`);
      const second = original.seen.findIndex((one, i) => one !== copy.seen[i]) + 1;
      assert.equal(second, 0, `The match is another one from second ${second}: the rules treat ${name} by its name`);
    } finally {
      delete WEAPONS.copia;
      LOADOUTS.forEach((pair, i) => pair.splice(0, 2, ...before[i]));
    }
  });
}
