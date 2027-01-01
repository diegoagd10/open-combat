import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test, { after } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
after(() => server.close());
const load = (name) => server.ssrLoadModule(`/src/${name}.ts`);
const { buildZocalo, MAP_SIZE, SPAWN, ZONES } = await load('zocalo');
const { Solids } = await load('match/solids');
const { PathFinder, Routes, mapSignature } = await load('match/routes');
const { BASES, CAPTURE, HOTSPOTS, LANES, PATROL, RETURNS, SIZES, STARTS } = await load('match/data');

const boxes = buildZocalo().filter(({ solid }) => solid);
const { routes, signature } = Routes.decode(Uint8Array.from(readFileSync('src/match/routes.bin')).buffer);
const REMEDY = 'Run node scripts/generate-routes.mjs and commit src/match/routes.bin';
const FLOOR = 0.15;

test('The bot routes were made for this map', () => assert.equal(signature, mapSignature(boxes), REMEDY));

test('The bot routes are the ones that the game physics allow today', () => {
  const built = Routes.build(new Solids(boxes, MAP_SIZE.width, MAP_SIZE.depth), MAP_SIZE.width, MAP_SIZE.depth, { ...SPAWN, verticalSpeed: 0, grounded: true });
  // The file rounds to centimetres.
  const now = Routes.decode(built.encode(signature).buffer).routes;
  assert.equal(now.size, routes.size, REMEDY);
  let different = 0;
  for (let i = 0; i < now.size; i++) {
    const moved = Math.hypot(now.x[i] - routes.x[i], now.y[i] - routes.y[i], now.z[i] - routes.z[i]) > 0.01;
    if (moved || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => now.link(i, k) !== routes.link(i, k))) different++;
  }
  assert.equal(different, 0, REMEDY);
});

const flat = (list) => list.map(([x, z]) => [x, FLOOR, z]);
const places = {
  Start: flat(STARTS.flat()),
  Respawn: flat(RETURNS),
  'Flag base': flat(BASES),
  // The stolen flag is planted beside the base's own.
  'Planted flag': flat(BASES.map(([x, z]) => [x + CAPTURE.trophy, z])),
  Lane: flat(LANES.filter(Boolean)),
  Hotspot: flat(HOTSPOTS.map(({ spot }) => spot)),
  Patrol: PATROL,
};

test('Players and bots can walk from everywhere to everywhere that matters', () => {
  const paths = new PathFinder(routes);
  const node = (name, [x, y, z]) => {
    // A patrol point is only a direction to walk in: the bots go to the nearest free place.
    const reach = name === 'Patrol' ? 2 : 0.6;
    const found = routes.nearest(x, y, z, reach);
    const near = found >= 0 && Math.hypot(routes.x[found] - x, routes.z[found] - z) <= reach && Math.abs(routes.y[found] - y) <= 0.5;
    assert(near, `${name} ${[x, y, z]} is not a place where somebody can stand`);
    return found;
  };
  const center = node('Hotspot', places.Hotspot[0]);
  const walk = (name, place, from, to) => {
    let found = null;
    paths.request(name, from, to, (path) => (found = path));
    paths.work(Infinity);
    assert(found, `${name} ${place} is cut off from the rest of the map`);
  };
  for (const [name, list] of Object.entries(places)) {
    for (const place of list) {
      const spot = node(name, place);
      walk(name, place, spot, center);
      walk(name, place, center, spot);
    }
  }
});

test('Every zone of the map can be entered', () => {
  for (const { name, area: [x0, z0, x1, z1], underground } of ZONES) {
    let inside = 0;
    for (let i = 0; i < routes.size; i++) {
      if (routes.x[i] > x0 && routes.x[i] < x1 && routes.z[i] > z0 && routes.z[i] < z1 && (!underground || routes.y[i] < -1)) inside++;
    }
    assert(inside > 0, `Nobody can enter ${name}`);
  }
});

test('The lists of places agree with each other', () => {
  const most = Math.max(...SIZES);
  for (const side of STARTS) assert.equal(new Set(side.map(String)).size, most, 'Each side needs a different start for each player');
  const known = new Set(RETURNS.map(String));
  for (const { name, returns } of HOTSPOTS) {
    for (const spot of returns.flat()) assert(known.has(String(spot)), `${name} asks to respawn at ${spot}, which is not in RETURNS`);
  }
});
