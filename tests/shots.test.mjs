// The bullets end where the crosshair points, against the map as it is drawn. No bullet stops in the air, and nobody shoots from hiding.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test, { after } from 'node:test';
import * as THREE from 'three';
import { createServer } from 'vite';
import { Drawn } from './drawn.mjs';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
after(() => server.close());
const load = (name) => server.ssrLoadModule(`/src/${name}.ts`);
const { buildMap, MAP_SIZE } = await load('zocalo');
const { Solids } = await load('partida/solidos');
const { Routes } = await load('partida/rutas');
const { Match, TICK } = await load('partida/partida');
const { ShoulderCamera } = await load('partida/camara');
const { VIEW } = await load('partida/datos');
const { coverBoxes } = await load('partida/cover');

const map = buildMap();
const drawn = await Drawn.build(map);
const world = (boxes, cover) => new Solids(boxes, MAP_SIZE.width, MAP_SIZE.depth, cover);
const cover = coverBoxes(map);
const solids = world(map.boxes.filter(({ solid }) => solid), cover);
const bullets = world(cover);
const { routes } = Routes.decode(Uint8Array.from(readFileSync('src/partida/rutas.bin')).buffer);

// The agreed numbers, apart from the game's data: metres, and shares of the shots.
const AGREED = { short: 1, air: 0.15, stopShort: 0.035, inTheAir: 0.008, hiding: 0.025 };
// Shares of the bullets near a vehicle that stop without touching the model. Its shape for bullets is made of boxes of 25 cm.
const MODEL = { auto: 0.19, taxi: 0.14, 'camion-caja': 0.11, 'camion-lona': 0.09 };
const THROUGH = 0.08;
const SHOTS = 6000;
const HIT_ZONES = { head: 0.14, body: 0.28 };

let state = 7919;
const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
const ahead = (from, way, distance) => from.map((value, i) => value + way[i] * distance);
const towards = (from, to) => {
  const way = to.map((value, i) => value - from[i]);
  const length = Math.hypot(...way);
  return [way.map((value) => value / length), length];
};
const AROUND = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((z) => [x, y, z])))
  .filter((way) => way.some(Boolean)).map((way) => way.map((value) => (value + 1e-7) / Math.hypot(...way)));

const matches = ['luz', 'patron'].map((character) => {
  const match = new Match(solids, routes, {
    character, random, team: character === 'luz' ? 'red' : 'serpiente', weapons: ['colibri', 'jaguar'], difficulty: 'Normal', south: false, size: 1, lives: 1, human: true,
  });
  match.brains.clear();
  // Without spread, each bullet has one place to go.
  match.scatter = (way) => way;
  match.phase = 'playing';
  return match;
});

// Aims from a place as the player does, with the camera of the game, and shoots once.
function shoot(match, place, yaw, pitch, crouch) {
  const { player } = match;
  match.fighters[1].place(100, 40, 85, 0);
  player.place(...place, yaw);
  Object.assign(player.look, { yaw, pitch });
  Object.assign(player.intent, { crouch, aim: true });
  for (let time = 0; time < 0.6; time += TICK) player.step(TICK, solids.near(player.body.x, player.body.z, 2.5));
  const camera = new THREE.PerspectiveCamera();
  const shoulder = new ShoulderCamera(camera, solids);
  for (let i = 0; i < 8; i++) {
    shoulder.look(new THREE.Vector3(player.body.x, player.body.y, player.body.z), yaw, pitch, player.crouched, 1);
    shoulder.follow(VIEW.aim, 1);
  }
  const origin = camera.position.toArray();
  const direction = camera.getWorldDirection(new THREE.Vector3()).toArray();
  match.aimFrom = { origin, direction };
  match.events = [];
  match.shoot(player, new Set());
  const { muzzle, impacts } = match.events.find(({ type }) => type === 'shot');
  Object.assign(player.kick, { yaw: 0, pitch: 0 });
  const along = (point) => point.reduce((sum, value, i) => sum + (value - origin[i]) * direction[i], 0);
  // The camera is behind: what is between it and the character does not count.
  const from = ahead(origin, direction, Math.max(0, along(player.eye)) + 0.3);
  return { muzzle, end: impacts[0].point, wanted: along(from) + drawn.ray(from, direction, 250).distance, reached: along(impacts[0].point), from, direction };
}

test('The bullets of 6,000 places of the map end where the crosshair points', () => {
  const wrong = { short: [], air: [], hiding: [] };
  for (let i = 0; i < SHOTS; ) {
    const node = Math.floor(random() * routes.size);
    const place = [routes.x[node], routes.y[node], routes.z[node]];
    if (place[1] > 5) continue;
    i++;
    const match = matches[i % 2];
    const [yaw, pitch, crouch] = [random() * Math.PI * 2, (random() - 0.5) * 0.5, random() < 0.4];
    const { muzzle, end, wanted, reached, from, direction } = shoot(match, place, yaw, pitch, crouch);
    const context = JSON.stringify({ character: match.player.character, place, yaw, pitch, crouch, wanted, reached });
    if (wanted - reached > AGREED.short) {
      wrong.short.push(context);
      const before = ahead(end, towards(muzzle, end)[0], -0.01);
      if (AROUND.every((way) => drawn.ray(before, way, AGREED.air).distance >= AGREED.air)) wrong.air.push(context);
    } else if (wanted > 4) {
      // Whoever is at the target has to see some part of the shooter that can be hit.
      const { head, chest, neck, eye } = match.player;
      const target = ahead(from, direction, Math.min(60, drawn.ray(from, direction, 250).distance) - 0.3);
      const beside = ([x, y, z], reach) => [x + Math.cos(yaw) * reach, y, z - Math.sin(yaw) * reach];
      const shoulder = [neck[0], neck[1] - HIT_ZONES.body * 0.6, neck[2]];
      const parts = [eye, chest, ...[-1, 1].flatMap((side) => [beside(head, side * HIT_ZONES.head), beside(shoulder, side * HIT_ZONES.body), beside(chest, side * HIT_ZONES.body)])];
      if (!parts.some((part) => bullets.clear(target, part))) wrong.hiding.push(context);
    }
  }
  console.log(`Of ${SHOTS} bullets, ${wrong.short.length} stop short, ${wrong.air.length} in the air, and ${wrong.hiding.length} leave from hiding`);
  const share = (name, limit, what) => assert(wrong[name].length <= limit * SHOTS, `${wrong[name].length} of ${SHOTS} bullets ${what}. The first ones:\n${wrong[name].slice(0, 5).join('\n')}`);
  share('air', AGREED.inTheAir, 'stop with nothing drawn around');
  share('short', AGREED.stopShort, 'stop more than a metre before the place under the crosshair');
  share('hiding', AGREED.hiding, 'leave from somebody who cannot be hit from there');
});

test('What stops the bullets in a vehicle has the shape of its model', () => {
  for (const kind of new Set(map.vehicles.map(({ name }) => name))) {
    // The vehicle alone in the middle of the map.
    const [x, z] = [100, 85];
    const own = world(coverBoxes({ ...map, vehicles: [{ name: kind, x, y: 0, z, yaw: 0 }] }).filter(({ part }) => part === 'vehiculos'));
    const { tree } = drawn.items.find(({ name }) => name === kind);
    let [rays, air, open] = [0, 0, 0];
    for (let i = 0; i < 5000; i++) {
      const angle = random() * Math.PI * 2;
      const from = [Math.cos(angle) * 9, 0.3 + random() * 3.5, Math.sin(angle) * 9];
      const [way] = towards(from, [(random() - 0.5) * 6, 0.3 + random() * 3.5, (random() - 0.5) * 6]);
      const seen = tree.ray(from, way, 18);
      const { distance } = own.ray(from[0] + x, from[1], from[2] + z, ...way, 18);
      if (seen === 18 && distance === 18) continue;
      rays++;
      if (seen - distance > 0.6) air++;
      if (distance - seen > 0.6) open++;
    }
    const wrong = `${kind}: of ${rays} bullets, ${air} stop where the model has nothing and ${open} pass through it. Run node scripts/cover.mjs`;
    console.log(wrong);
    assert(air < rays * MODEL[kind] && open < rays * THROUGH, wrong);
  }
});
