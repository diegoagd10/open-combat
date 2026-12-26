import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, ws: false, hmr: false }, appType: 'custom', logLevel: 'error' });
const load = (path) => server.ssrLoadModule(path);
const { buildZocalo, MAP_SIZE } = await load('/src/zocalo.ts');
const { Solids } = await load('/src/partida/solidos.ts');
const { Routes } = await load('/src/partida/rutas.ts');
const { Match } = await load('/src/partida/partida.ts');
const { BASES, LANES } = await load('/src/partida/datos.ts');
const AGREED = { hold: 120, limit: 600, lost: 30, respawnWait: 12 };
const { buffer, byteOffset, length } = fs.readFileSync('src/partida/rutas.bin');
const { routes } = Routes.decode(buffer.slice(byteOffset, byteOffset + length));
const solids = new Solids(buildZocalo().filter((box) => box.solid), MAP_SIZE.width, MAP_SIZE.depth);

const seeded = (seed) => {
  let state = seed * 7919;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
};
const create = (options) => new Match(solids, routes, {
  team: 'red', weapons: ['colibri', 'jaguar'], difficulty: 'Normal', south: false, mode: 'bandera', ...options,
});

function rules() {
  for (const [x, z] of [...BASES, ...LANES.filter(Boolean)]) assert(routes.nearest(x, 0.15, z, 0.6) >= 0, `Isolated point: ${x}, ${z}`);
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
    step(3.1);
    const [me, , foe] = match.fighters;
    const { red, serpiente } = match.objective.banners;
    const go = (fighter, [x, y, z], dx = 0) => fighter.place(x + dx, y, z, 0);
    for (const [i, fighter] of match.fighters.entries()) if (fighter !== me) fighter.place(40 + i * 3, 0.15, 108, 0);
    return { match, me, foe, red, serpiente, news, step, go };
  };
  const steal = (game) => {
    game.go(game.me, game.serpiente.home);
    game.step(0.1);
    assert.equal(game.serpiente.carrier, game.me, 'Touching the rival flag does not take it');
  };
  const plant = (game) => {
    steal(game);
    game.go(game.me, game.red.home, 1.5);
    game.step(0.1);
    assert.equal(game.serpiente.state, 'held', 'The flag is not left at the base');
  };

  let game = start();
  plant(game);
  game.step(AGREED.hold - 1);
  assert.equal(game.match.phase, 'playing', 'It is won too early');
  game.step(1.2);
  assert.deepEqual([game.match.phase, game.match.winner], ['over', 'red'], 'Two minutes do not win');
  const { time } = game.match;
  game.step(3);
  assert.equal(game.match.time, time, 'The clock goes on after the match ends');

  game = start();
  plant(game);
  game.step(60);
  game.me.place(40, 0.15, 100, 0);
  game.go(game.foe, game.red.home);
  game.step(1);
  assert.deepEqual([game.red.state, game.red.carrier], ['home', null], 'The rival flag can be taken while your own is away');
  assert(game.match.objective.marks(game.foe).some(({ locked }) => locked), 'The locked flag is not marked');
  assert(game.match.objective.task(game.foe), 'Nothing explains why the flag cannot be taken');
  game.foe.hurt(100, 0);
  assert.equal(game.match.objective.task(game.foe), null, 'The notice stays while waiting to respawn');
  game.step(AGREED.respawnWait + 0.1);
  game.go(game.foe, game.serpiente.point);
  game.step(0.1);
  assert.deepEqual([game.serpiente.state, game.serpiente.carrier], ['carried', game.foe], 'The owner does not pick up the flag');
  const { held } = game.serpiente;
  game.step(5);
  assert.equal(game.serpiente.held, held, 'The clock runs while the flag is away from the base');
  game.go(game.foe, [96, 0.15, 128]);
  game.step(0.1);
  assert.equal(game.serpiente.state, 'carried', 'It counts as recovered before reaching home');
  game.foe.hurt(100, 0);
  game.step(0.1);
  assert.equal(game.serpiente.state, 'dropped');
  game.go(game.me, game.serpiente.point);
  game.step(0.1);
  game.go(game.me, game.red.home, 1.5);
  game.step(0.1);
  assert.equal(game.serpiente.state, 'held', 'The thieves cannot take it back to their base');
  assert(Math.abs(game.serpiente.held - held) < 0.1, 'The clock does not go on where it stopped');

  game = start();
  steal(game);
  game.go(game.me, [96, 0.15, 128]);
  game.step(0.1);
  game.me.hurt(100, 0);
  game.step(0.1);
  assert.equal(game.serpiente.state, 'dropped', 'The carrier goes down and the flag does not drop');
  assert.equal(game.me.laden, false);
  game.step(AGREED.respawnWait - 0.5);
  assert(!game.me.alive, 'The carrier respawns too soon');
  game.step(0.5);
  assert(game.me.alive && game.me.lives === Infinity, 'The carrier does not respawn');
  game.step(AGREED.lost - AGREED.respawnWait - 1);
  assert.equal(game.serpiente.state, 'dropped', 'A forgotten flag goes back too soon');
  game.step(1);
  assert.equal(game.serpiente.state, 'home', 'A forgotten flag does not go back');

  game = start();
  steal(game);
  game.go(game.me, [96, 0.15, 128]);
  game.step(0.1);
  game.me.hurt(100, 0);
  game.step(0.1);
  game.go(game.foe, game.serpiente.point);
  game.step(0.1);
  assert.equal(game.serpiente.carrier, game.foe, 'Your own flag on the ground cannot be picked up');
  game.go(game.foe, game.serpiente.home);
  game.step(0.1);
  assert.deepEqual([game.serpiente.state, game.serpiente.held, game.foe.laden], ['home', 0, false], 'Bringing it home does not recover it');
  assert.deepEqual(game.news, ['taken', 'dropped', 'rescued', 'recovered']);
  game.go(game.foe, game.red.home);
  game.step(0.1);
  assert.equal(game.red.carrier, game.foe, 'After recovering yours, the rival flag stays locked');

  game = start();
  plant(game);
  game.step(60);
  game.go(game.me, [40, 0.15, 100]);
  game.go(game.foe, game.serpiente.point);
  game.step(0.1);
  game.go(game.foe, game.serpiente.home);
  game.step(0.1);
  assert.equal(game.serpiente.state, 'home');
  game.go(game.foe, [40, 0.15, 112]);
  game.step(AGREED.limit - 1 - game.match.time);
  assert.equal(game.match.phase, 'playing', 'The time limit comes too soon');
  game.step(1.1);
  assert.deepEqual([game.match.phase, game.match.winner], ['over', 'red'], 'At the limit, the longest hold does not win');
  console.log('Taking, carrying, dropping, returning, holding, locking and recovering correct.');
}

function matches() {
  for (const [seed, size] of [1, 2, 4, 4, 8].entries()) {
    const match = create({ human: false, random: seeded(seed + 1), size, south: seed % 2 === 1 });
    const count = { taken: 0, planted: 0, rescued: 0, recovered: 0, dropped: 0, returned: 0 };
    while (match.phase !== 'over') {
      match.step();
      for (const event of match.events) if (event.type === 'news') count[event.news]++;
      match.events = [];
      assert(match.time < AGREED.limit + 1, 'The match does not end');
    }
    assert(count.taken > 0, `${size} vs ${size}: nobody takes a flag`);
    console.log(`${size} vs ${size}: ${match.winner ?? 'draw'} in ${match.time.toFixed(0)} s`, JSON.stringify(count));
  }
}

try {
  rules();
  matches();
} finally {
  await server.close();
}
