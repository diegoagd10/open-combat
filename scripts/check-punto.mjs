import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(path);
const { buildZocalo, MAP_SIZE } = await load('/src/zocalo.ts');
const { Solids } = await load('/src/partida/solidos.ts');
const { Routes } = await load('/src/partida/rutas.ts');
const { Match } = await load('/src/partida/partida.ts');
const { HOTSPOTS } = await load('/src/partida/datos.ts');
const AGREED = { goal: 120, limit: 600, stay: 60, preview: 10, respawnWait: 8 };
const { buffer, byteOffset, length } = fs.readFileSync('src/partida/rutas.bin');
const { routes } = Routes.decode(buffer.slice(byteOffset, byteOffset + length));
const solids = new Solids(buildZocalo().filter((box) => box.solid), MAP_SIZE.width, MAP_SIZE.depth);

const seeded = (seed) => {
  let state = seed * 7919;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
};
const create = (options) => new Match(solids, routes, {
  team: 'red', weapons: ['colibri', 'jaguar'], difficulty: 'Normal', south: false, mode: 'punto', ...options,
});
const near = (actual, expected, message) => assert(Math.abs(actual - expected) < 0.1, `${message}: ${actual}`);

function rules() {
  for (const { name, spot: [x, z] } of HOTSPOTS) assert(routes.nearest(x, 0.15, z, 0.6) >= 0, `Isolated zone: ${name}`);
  const start = () => {
    const match = create({ human: true, random: seeded(1), size: 2 });
    match.brains.clear();
    const news = [];
    const step = (seconds) => {
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        match.step();
        news.push(...match.events.filter(({ type }) => type === 'news').map((event) => event.news));
        match.events = [];
      }
    };
    for (const [i, fighter] of match.fighters.entries()) fighter.place(94 + i * 3, 0.15, 44, 0);
    step(3);
    const [me, , foe] = match.fighters;
    const { objective } = match;
    const enter = (fighter, dx = 0) => {
      const [x, y, z] = objective.zone.point;
      fighter.place(x + dx, y, z, 0);
    };
    const leave = (fighter) => fighter.place(94, 0.15, 44, 0);
    return { match, me, foe, objective, news, step, enter, leave };
  };

  let game = start();
  game.step(5);
  assert.deepEqual(game.objective.held, { red: 0, serpiente: 0 }, 'An empty zone scores');
  game.enter(game.me);
  game.step(10);
  near(game.objective.held.red, 10, 'Holding alone does not score one second per second');
  near(game.me.scored, 10, 'The table does not count the time inside');
  game.enter(game.foe, 3);
  game.step(5);
  near(game.objective.held.red, 10, 'A contested zone scores');
  assert.equal(game.objective.held.serpiente, 0, 'A contested zone scores for the rival');
  game.me.hurt(100, 0);
  game.step(5);
  near(game.objective.held.serpiente, 5, 'A fallen fighter still contests the zone');
  game.step(AGREED.respawnWait - 5.5);
  assert(!game.me.alive, 'The fallen fighter respawns too soon');
  game.step(1);
  assert(game.me.alive && game.me.lives === Infinity, 'The fallen fighter does not respawn');
  assert.deepEqual(game.news, ['seized', 'seized']);

  game = start();
  game.enter(game.me);
  const [first, second] = game.objective.zones;
  game.step(AGREED.stay - AGREED.preview - 1);
  assert.equal(game.objective.next, null, 'The next zone shows too early');
  game.step(2);
  assert.equal(game.objective.next, second, 'The next zone does not show');
  assert.equal(game.objective.zone, first);
  game.step(AGREED.preview);
  assert.equal(game.objective.zone, second, 'The zone does not move');
  near(game.objective.held.red, AGREED.stay, 'The old zone still scores');
  assert(game.news.includes('moved'));
  game.enter(game.me);
  game.step(AGREED.goal - AGREED.stay - 1.5);
  assert.equal(game.match.phase, 'playing', 'It is won too early');
  game.leave(game.me);
  game.step(2);
  game.enter(game.me);
  game.step(2);
  assert.deepEqual([game.match.phase, game.match.winner], ['over', 'red'], 'Reaching the goal does not win');

  game = start();
  game.enter(game.foe);
  game.step(20);
  game.leave(game.foe);
  game.step(AGREED.limit - 21);
  assert.equal(game.match.phase, 'playing', 'The time limit comes too soon');
  game.step(2);
  assert.deepEqual([game.match.phase, game.match.winner], ['over', 'serpiente'], 'At the limit, the longest hold does not win');

  game = start();
  game.step(AGREED.limit + 1);
  assert.deepEqual([game.match.phase, game.match.winner], ['over', null], 'Without scoring it is not a draw');
  console.log('Scoring, contesting, moving, warning and winning correct.');
}

function matches() {
  for (const [seed, size] of [1, 2, 4, 4, 8].entries()) {
    const match = create({ human: false, random: seeded(seed + 1), size, south: seed % 2 === 1 });
    const count = { seized: 0, moved: 0 };
    while (match.phase !== 'over') {
      match.step();
      for (const event of match.events) if (event.type === 'news') count[event.news]++;
      match.events = [];
      assert(match.time < AGREED.limit + 1, 'The match does not end');
    }
    const { red, serpiente } = match.objective.held;
    assert(red + serpiente > 0, `${size} vs ${size}: nobody scores`);
    console.log(`${size} vs ${size}: ${match.winner ?? 'draw'} in ${match.time.toFixed(0)} s, ${red.toFixed(0)} to ${serpiente.toFixed(0)}`, JSON.stringify(count));
  }
}

try {
  rules();
  matches();
} finally {
  await server.close();
}
