import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, ws: false, watch: null }, logLevel: 'error' });
after(() => server.close());
const load = path => server.ssrLoadModule('/src/' + path + '.ts');
const { Routes } = await load('partida/rutas');
const { Solids } = await load('partida/solidos');
const { rayDistance } = await load('physics');
const { buildZocalo, MAP_SIZE } = await load('zocalo');
const boxes = buildZocalo().filter(box => box.solid);
const solids = new Solids(boxes, MAP_SIZE.width, MAP_SIZE.depth);
const { routes } = Routes.decode(Uint8Array.from(readFileSync('src/partida/rutas.bin')).buffer);

function seeded(state) {
  return () => (state = state * 48271 % 2147483647) / 2147483647;
}
test('256 indexed rays agree with a full map scan', () => {
  const random = seeded(7919);
  let hits = 0;
  for (let i = 0; i < 256; i++) {
    const node = Math.floor(random() * routes.size);
    const from = [routes.x[node], routes.y[node] + 1.6, routes.z[node]];
    const angle = random() * 2 * Math.PI;
    const pitch = [0, 0.15, -0.2, 0][i % 4];
    const dir = i % 16 === 0 ? [0, -1, 0] :
      [Math.cos(angle) * Math.cos(pitch), Math.sin(pitch), Math.sin(angle) * Math.cos(pitch)];
    const limit = i % 5 === 0 ? 3 : 250;
    const expected = rayDistance(from, dir, limit, boxes);
    const hit = solids.ray(...from, ...dir, limit);
    const context = JSON.stringify({ i, from, dir, limit, expected, actual: hit.distance });
    assert(Math.abs(hit.distance - expected) < 1e-6, context);
    assert.equal(hit.box !== null, expected < limit, context);
    if (hit.box) hits++;
  }
  assert(hits > 0 && hits < 256, 'Exercise both hits and misses');
});
