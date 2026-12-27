// The windows of the upper floors are exits: a player can jump out of every one, its models leave the same hole and
// no wall crosses it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test, { after } from 'node:test';
import { createServer } from 'vite';
import { inside, io, triangles } from './models.mjs';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
after(() => server.close());
const load = (name) => server.ssrLoadModule(`/src/${name}.ts`);
const { buildMap, MAP_SIZE } = await load('zocalo');
const { Solids } = await load('partida/solidos');
const { Match, TICK } = await load('partida/partida');
const { Routes } = await load('partida/rutas');

// Agreed with Diego, apart from the game's data.
const AGREED = { windows: 83, width: 2.4, height: 2.2, seconds: 3, clear: 1.2 };

const { boxes, exits } = buildMap();
const solids = new Solids(boxes.filter(({ solid }) => solid), MAP_SIZE.width, MAP_SIZE.depth);
const { routes } = Routes.decode(Uint8Array.from(readFileSync('src/partida/rutas.bin')).buffer);
const OUT = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
const name = ({ part, side, area: [x0, z0, x1, z1] }) => `${part} ${side} at ${((x0 + x1) / 2).toFixed(1)}, ${((z0 + z1) / 2).toFixed(1)}`;

// Runs at the window from the room and presses jump once, as a player would.
function leave({ side, area: [x0, z0, x1, z1], floor }, sprint) {
  const match = new Match(solids, routes, { random: () => 0.5, team: 'red', weapons: ['colibri', 'jaguar'], difficulty: 'Normal', south: false, size: 1, lives: 1, human: true });
  match.brains.clear();
  match.phase = 'playing';
  match.time = 0;
  const { player } = match;
  const [outX, outZ] = OUT[side];
  // Metres from the middle of the wall towards the street.
  const past = () => (player.body.x - (x0 + x1) / 2) * outX + (player.body.z - (z0 + z1) / 2) * outZ;
  player.place((x0 + x1) / 2 - outX * 1.6, floor, (z0 + z1) / 2 - outZ * 1.6, Math.atan2(-outX, -outZ));
  let out = false;
  let health = player.health;
  for (let time = 0; time < AGREED.seconds; time += TICK) {
    const going = past() < 2;
    Object.assign(player.intent, { forward: going ? 1 : 0, sprint: sprint && going, jump: time === 0 });
    match.step();
    out ||= past() > 0.9;
    // Health comes back by itself, so a wound must be caught when it happens.
    health = Math.min(health, player.health);
  }
  return { out, health, landed: player.body.grounded };
}

test('The upper floors have the agreed windows', () => {
  assert.equal(exits.length, AGREED.windows);
  for (const exit of exits) {
    const [x0, z0, x1, z1] = exit.area;
    const width = 'NS'.includes(exit.side) ? x1 - x0 : z1 - z0;
    assert(width > AGREED.width - 0.01 && exit.high - exit.low > AGREED.height - 0.01, `${name(exit)} is smaller than agreed`);
  }
});

test('A player can jump out of every window and lands unhurt', () => {
  const failed = [];
  for (const exit of exits) {
    for (const sprint of [false, true]) {
      const { out, health, landed } = leave(exit, sprint);
      const how = `${name(exit)}, ${sprint ? 'sprinting' : 'jogging'}`;
      if (!out) failed.push(`${how}: cannot get out`);
      else if (!landed) failed.push(`${how}: does not land`);
      else if (health < 100) failed.push(`${how}: gets hurt`);
    }
  }
  assert.deepEqual(failed, []);
});

const parts = [...new Set(exits.map((exit) => exit.part))];
const models = await Promise.all(parts.flatMap((part) => [part, `${part}-lejos`].map(async (file) =>
  ({ part, file, model: triangles(await io.read(`art/models/${part}/${file}.glb`)) }))));

test('The near and far models leave every window open', () => {
  const failed = [];
  for (const { part, file, model } of models) {
    for (const exit of exits.filter((exit) => exit.part === part)) {
      const [x0, z0, x1, z1] = exit.area;
      // Across the wall it goes past both faces, where a thin leftover could lie.
      const [slackX, slackZ] = OUT[exit.side][0] ? [-0.02, 0.04] : [0.04, -0.02];
      const found = inside(model, [x0 + slackX, exit.low + 0.04, z0 + slackZ], [x1 - slackX, exit.high - 0.04, z1 - slackZ]);
      if (found.size) failed.push(`${file}.glb covers ${name(exit)} with ${[...found.keys()].join(', ')}`);
    }
  }
  assert.deepEqual(failed, []);
});

// The space in front of a window, as wide as the hole. A railing as high as the sill may stand there.
function front({ side, area: [x0, z0, x1, z1], low, high }, towards) {
  const slack = 0.03;
  const lo = [x0 + slack, low + 0.2, z0 + slack];
  const hi = [x1 - slack, high - slack, z1 - slack];
  const axis = OUT[side][0] ? 0 : 2;
  const [least, most] = axis ? [z0, z1] : [x0, x1];
  if ((OUT[side][0] || OUT[side][1]) * towards > 0) [lo[axis], hi[axis]] = [most + 0.02, most + AGREED.clear];
  else [lo[axis], hi[axis]] = [least - AGREED.clear, least - 0.02];
  return [lo, hi];
}

test('No wall stands in front of a window, on the map or in the models', () => {
  const failed = [];
  for (const exit of exits) {
    for (const [where, towards] of [['inside', -1], ['outside', 1]]) {
      const [lo, hi] = front(exit, towards);
      const crossed = boxes.some((box) => box.solid && [['x', 'width'], ['y', 'height'], ['z', 'depth']].every(([axis, size], k) =>
        box[axis] - box[size] / 2 < hi[k] && box[axis] + box[size] / 2 > lo[k]));
      if (crossed) failed.push(`map: ${name(exit)}, ${where}`);
    }
  }
  // Outside, the models have ornaments, plants and lights that nobody collides with.
  for (const { part, file, model } of models) {
    for (const exit of exits.filter((exit) => exit.part === part)) {
      const found = inside(model, ...front(exit, -1));
      if (found.size) failed.push(`${file}.glb: ${name(exit)}, inside, ${[...found.keys()].join(', ')}`);
    }
  }
  assert.deepEqual(failed, []);
});

// A niche is fine. A hole through the wall that the map does not have is a window with something behind it.
test('The near and far models have no hole through a wall of the map', () => {
  const failed = new Set();
  const facades = new Map(exits.map((exit) => [exit.part + exit.side, exit]));
  for (const { part, side, area, floor } of facades.values()) {
    const across = OUT[side][0] ? 0 : 2;
    const along = 2 - across;
    const face = 'NW'.includes(side) ? area[across ? 3 : 2] : area[across ? 1 : 0];
    const y = floor + 1.7;
    const [least, most] = 'NW'.includes(side) ? [face - 0.98, face + 0.2] : [face - 0.2, face + 0.98];
    const spans = boxes.filter((box) => box.solid && box.part === part && Math.abs(box.y - y) < box.height / 2).map((box) => {
      const [at, thick, middle, long] = across ? [box.z, box.depth, box.x, box.width] : [box.x, box.width, box.z, box.depth];
      return { low: at - thick / 2, high: at + thick / 2, from: middle - long / 2, to: middle + long / 2 };
    }).filter(({ low, high }) => Math.abs(('NW'.includes(side) ? high : low) - face) < 0.01 && high - low > 0.9);
    for (const { file, model } of models.filter((other) => other.part === part)) {
      const wall = model.map(({ points, order, material }) => {
        const close = [];
        for (let i = 0; i < order.length; i += 3) {
          const v = [0, 1, 2].map((k) => points[order[i + k] * 3 + across]);
          if (Math.min(...v) < most && Math.max(...v) > least) close.push(order[i], order[i + 1], order[i + 2]);
        }
        return { points, order: close, material };
      });
      for (const { from, to } of spans) {
        for (let at = from + 0.25; at < to; at += 0.5) {
          const [lo, hi] = [[0, y - 0.05, 0], [0, y + 0.05, 0]];
          [lo[across], hi[across], lo[along], hi[along]] = [least, most, at - 0.05, at + 0.05];
          if (!inside(wall, lo, hi).size) failed.add(`${file}.glb ${side} at ${at.toFixed(1)}`);
        }
      }
    }
  }
  assert.deepEqual([...failed], []);
});
