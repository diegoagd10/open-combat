import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null }, logLevel: 'error' });
const load = (path) => server.ssrLoadModule(path);
const { buildZocalo, MAP_SIZE } = await load('/src/zocalo.ts');
const { Solids } = await load('/src/partida/solidos.ts');
const { Routes } = await load('/src/partida/rutas.ts');
const { Match } = await load('/src/partida/partida.ts');
const { Brain } = await load('/src/partida/bots.ts');
const { still } = await load('/src/partida/combatiente.ts');
const { BLAST, PINATA, RULES, THROW } = await load('/src/partida/datos.ts');
const { fly, toss, solveLob } = await load('/src/partida/granadas.ts');
const { buffer, byteOffset, length } = fs.readFileSync('src/partida/rutas.bin');
const { routes } = Routes.decode(buffer.slice(byteOffset, byteOffset + length));
const solids = new Solids(buildZocalo().filter((box) => box.solid), MAP_SIZE.width, MAP_SIZE.depth);

const seeded = (seed) => {
  let state = seed * 7919;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
};
const setup = (extra = {}) => ({ team: 'red', weapons: ['colibri', 'jaguar'], difficulty: 'Normal', south: false, human: true, random: seeded(3), ...extra });
const inside = ([x, y, z]) => solids.near(x, z, 0.1).some((box) => {
  const [dx, dz] = [x - box.x, z - box.z];
  const [cos, sin] = [Math.cos(box.yaw), Math.sin(box.yaw)];
  return Math.abs(dx * cos - dz * sin) < box.width / 2 && Math.abs(dx * sin + dz * cos) < box.depth / 2 && Math.abs(y - box.y) < box.height / 2;
});

function flight() {
  const random = seeded(9);
  let rested = 0;
  let total = 0;
  for (let i = 0; i < 900; i++) {
    const node = Math.floor(random() * routes.size);
    const from = [routes.x[node], routes.y[node] + 1.6, routes.z[node]];
    if (inside(from)) continue;
    const grenade = toss(from, random() * 6.28, random() * 1.8 - 0.7);
    for (let step = 0; step < 6 * 60; step++) {
      fly(grenade, 1 / 60, solids);
      assert(!inside(grenade.position), `A grenade enters a wall at ${grenade.position.map((n) => n.toFixed(2))}`);
    }
    total++;
    if (grenade.resting) rested++;
  }
  assert(rested / total > 0.93, `Only ${rested} of ${total} grenades come to rest in 6 s`);
  console.log(`${total} throws all over the map: none crosses a wall and ${rested} come to rest.`);
}

function ready() {
  const match = new Match(solids, routes, setup());
  while (match.phase === 'countdown') match.step();
  match.brains.clear();
  match.events = [];
  match.fighters.forEach((fighter, i) => fighter.place(80 + i * 3, 0.15, 164, 0));
  return match;
}
const at = (match, owner, position) => match.projectiles.push({ id: 900 + match.projectiles.length, owner, position, velocity: [0, 0, 0], resting: true, age: PINATA.fuse - 0.001, beep: 9 });
const FLOOR = 0.15;

function throwing() {
  const match = ready();
  const { player } = match;
  player.place(96, FLOOR, 128, 0);
  const step = (intent, frames) => {
    for (let i = 0; i < frames; i++) {
      player.intent = { ...still(), ...intent };
      match.step();
    }
  };
  step({ grenade: true }, 90);
  assert.equal(match.projectiles.length, 0, 'It leaves the hand while G is held');
  assert(Math.abs(player.toss.time - THROW.hold) < 1e-6, 'It does not wait with the arm back');
  step({ grenade: true, fire: true }, 5);
  assert.equal(player.shots, 0, 'It fires with a grenade in hand');
  step({ grenade: true, aim: true }, 2);
  assert.equal(player.toss, null, 'Right click does not cancel');
  step({ grenade: true }, 20);
  assert.equal(player.toss, null, 'It starts again without releasing G');
  assert.equal(player.grenades, 2);
  step({}, 1);
  step({ grenade: true }, 60);
  player.lower();
  step({}, 80);
  assert.equal(player.grenades, 2, 'Pausing with G held throws it');
  step({ grenade: true }, 1);
  step({}, 80);
  assert.equal(player.grenades, 1, 'A tap does not throw');
  assert.equal(match.projectiles.length, 1);
  step({ grenade: true }, 1);
  step({}, 80);
  step({ grenade: true }, 1);
  step({}, 80);
  assert.equal(player.grenades, 0);
  assert.equal(match.events.filter(({ type }) => type === 'throw').length, 2, 'More than two per life');
  const [first] = match.events.filter(({ type }) => type === 'throw');
  step({}, 200);
  const burst = match.events.find(({ type }) => type === 'burst');
  assert(Math.abs(burst.projectile.age - PINATA.fuse) < 0.03, 'The fuse does not last what it should');
  assert.equal(burst.projectile.id, first.projectile.id);
  player.revive(96, FLOOR, 128, 0);
  assert.equal(player.grenades, 2, 'A new life does not bring two grenades');
  console.log('Hold, cancel, pause, tap, two per life and fuse correct.');
}

function pinata() {
  const health = (distance, change = () => undefined) => {
    const match = ready();
    const { player } = match;
    const [victim] = match.team('serpiente');
    player.place(96, FLOOR, 140, 0);
    victim.place(96, FLOOR, 122, 0);
    change(match, victim);
    at(match, player, [96, FLOOR + 0.08, 122 + distance]);
    match.step();
    return { match, victim, player };
  };
  const close = health(1);
  assert(!close.victim.alive && close.player.downs === 1, 'It does not kill almost on top');
  assert(close.victim.blown && !close.victim.body.grounded, 'The body is not thrown');
  const from = close.victim.body.z;
  for (let i = 0; i < 90; i++) close.match.step();
  assert(close.victim.body.grounded && from - close.victim.body.z > 0.8, `The body flies ${(from - close.victim.body.z).toFixed(2)} m`);
  const steps = [2, 3, 4, 5].map((distance) => health(distance).victim.health);
  assert(steps.every((value, i) => value > 0 && value < 100 && (i === 0 || value > steps[i - 1])), `Health by distance: ${steps}`);
  assert.equal(health(6).victim.health, 100, 'It hurts too far away');
  const mate = ready();
  const friend = mate.team('red')[1];
  friend.place(96, FLOOR, 122, 0);
  mate.player.place(98, FLOOR, 122, 0);
  at(mate, mate.player, [96.5, FLOOR + 0.08, 122]);
  mate.step();
  assert.equal(friend.health, 100, 'It hurts a teammate');
  assert(mate.player.health < 100 || !mate.player.alive, 'It does not hurt whoever throws it');
  assert.equal(mate.player.downs, 0);
  const wall = solids.all.find(({ width, depth, height, y, yaw, x, z }) => !yaw && height > 2.5 && y - height / 2 < 0.3 && y + height / 2 > 2.6 && width < 0.6 && depth > 4 && routes.nearest(x - 1.2, FLOOR, z, 0.6) >= 0 && routes.nearest(x + 1.2, FLOOR, z, 0.6) >= 0);
  assert(wall, 'There is no wall to test');
  const cover = ready();
  const [hidden] = cover.team('serpiente');
  hidden.place(wall.x - 1.2, FLOOR, wall.z, 0);
  at(cover, cover.player, [wall.x + 1, FLOOR + 0.1, wall.z]);
  cover.step();
  assert.equal(hidden.health, 100, 'A wall does not protect');
  console.log(`Piñata: kills at 1 m, health left at 2, 3, 4 and 5 m: ${steps.map(Math.round).join(', ')}. Walls and teammates protected.`);
}

function hearing() {
  const match = ready();
  const { player } = match;
  const [near, far, hit] = match.team('serpiente');
  player.place(96, FLOOR, 160, 0);
  near.place(96, FLOOR, 110, 0);
  far.place(96, FLOOR, 30, 0);
  hit.place(92, FLOOR, 103, 0);
  const brains = [near, far, hit].map((fighter) => new Brain(fighter, match, 0));
  [near, far, hit].forEach((fighter, i) => match.brains.set(fighter, brains[i]));
  const place = [96, FLOOR + 0.08, 103];
  at(match, player, place);
  match.step();
  assert(hit.health < 100, 'The blast does not reach the rival next to it');
  assert.deepEqual(brains[0].last, place, 'A rival hears the burst somewhere else');
  assert.equal(brains[1].last, null, 'It is heard from too far away');
  assert.deepEqual(brains[2].last, place, 'A wounded rival knows where the thrower is');
  console.log('Rivals hear the burst where it happens, without finding out where the thrower is.');
}

function matches() {
  for (const seed of [0, 1, 2, 3, 4]) {
    const match = new Match(solids, routes, setup({ human: false, random: seeded(seed + 21), south: seed % 2 === 1 }));
    const count = { throw: 0, down: 0, pinata: 0, own: 0 };
    let slowest = 0;
    while (match.phase !== 'over') {
      const start = performance.now();
      match.step();
      slowest = Math.max(slowest, performance.now() - start);
      for (const event of match.events) {
        if (event.type === 'throw') count.throw++;
        if (event.type !== 'down') continue;
        count.down++;
        if (event.weapon !== 'pinata') continue;
        count.pinata++;
        if (event.victim === event.shooter) count.own++;
      }
      match.events = [];
      assert(match.time < 900, 'The match does not end');
    }
    assert(count.throw > 2, `The bots throw ${count.throw}`);
    assert.equal(match.fighters.reduce((sum, { lives }) => sum + RULES.lives - lives, 0), count.down);
    console.log(`Match of ${match.time.toFixed(0)} s: ${count.throw} thrown, ${count.pinata} of ${count.down} takedowns with a Piñata (${count.own} own), slowest step ${slowest.toFixed(1)} ms.`);
  }
}

function fleeing() {
  let safe = 0;
  for (let i = 0; i < 12; i++) {
    const match = new Match(solids, routes, setup({ random: seeded(i + 2) }));
    while (match.phase === 'countdown') match.step();
    const [rival] = match.team('serpiente');
    for (const fighter of match.brains.keys()) if (fighter !== rival) match.brains.delete(fighter);
    const [x, z] = [[84.5, 127.5], [92.5, 127.5], [87, 123]][i % 3];
    rival.place(x, FLOOR, z, i);
    match.projectiles.push({ id: 900, owner: match.player, position: [x + 1.5 * Math.cos(i), FLOOR + 0.08, z + 1.5 * Math.sin(i)], velocity: [0, 0, 0], resting: true, age: 0, beep: 9 });
    for (let j = 0; j < 185; j++) match.step();
    if (rival.alive) safe++;
  }
  assert(safe >= 10, `Only ${safe} of 12 rivals get away`);
  const match = ready();
  const [rival] = match.team('serpiente');
  match.player.place(88, FLOOR, 137, 0);
  rival.place(87, FLOOR, 123, Math.PI);
  const brain = new Brain(rival, match, 0);
  match.brains.set(rival, brain);
  assert(brain.lobAt([88, FLOOR, 137]), 'The rival has no throw at the player');
  while (!match.projectiles.length && match.time < 3) match.step();
  assert.equal(match.projectiles.length, 1, 'The rival does not throw');
  const [{ position }] = match.projectiles;
  for (let i = 0; i < 150; i++) match.step();
  const miss = Math.hypot(position[0] - 88, position[2] - 137);
  assert(miss < 3, `It lands ${miss.toFixed(1)} m from the player`);
  console.log(`${safe} of 12 rivals get away from a Piñata at 1.5 m. A bot's throw lands ${miss.toFixed(1)} m from its target.`);
}

try {
  flight();
  throwing();
  pinata();
  fleeing();
  hearing();
  matches();
  assert(solveLob([96, 1.8, 128], [96, 0.2, 114], 3, solids).miss < 1.5);
  assert(BLAST.reach < 6);
} finally {
  await server.close();
}
