// Runs and jumps all over the map without a browser. After every step, the rules that must always hold. The checks do not use the
// game's own collision code. SEED and PLACES change the sample.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
const load = (name) => server.ssrLoadModule(`/src/${name}.ts`);
const { move, jump } = await load('physics');
const { Solids } = await load('partida/solidos');
const { toss, fly } = await load('partida/granadas');
const { Routes } = await load('partida/rutas');
const { buildZocalo, MAP_SIZE } = await load('zocalo');
await server.close();
const { routes } = Routes.decode(Uint8Array.from(readFileSync('src/partida/rutas.bin')).buffer);

// The agreed numbers, apart from the game's data.
const AGREED = { radius: 0.35, height: 1.8, crouched: 1.45, step: 0.45, reach: 1.45, jog: 4.3, sprint: 7.5, hop: 7 };
const TICK = 1 / 60;
const boxes = buildZocalo().filter(({ solid }) => solid);
const world = (list) => new Solids(list, MAP_SIZE.width, MAP_SIZE.depth);
const solids = world(boxes);

function seeded(state) {
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

function local(box, x, z) {
  const [dx, dz] = [x - box.x, z - box.z];
  const [cos, sin] = [Math.cos(box.yaw), Math.sin(box.yaw)];
  return [dx * cos - dz * sin, dx * sin + dz * cos];
}

// How deep a body is inside a box, in metres. Zero or less is outside.
function depth(box, body) {
  const [x, z] = local(box, body.x, body.z);
  const [dx, dz] = [Math.abs(x) - box.width / 2, Math.abs(z) - box.depth / 2];
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
  const across = AGREED.radius - (outside > 0 ? outside : Math.max(dx, dz));
  return Math.min(across, box.y + box.height / 2 - body.y, body.y + body.height - (box.y - box.height / 2));
}

// Where a line enters a box, from 0 to 1, or null.
function crossing(box, from, to) {
  const [ax, az] = local(box, from[0], from[2]);
  const [bx, bz] = local(box, to[0], to[2]);
  let [enter, exit] = [0, 1];
  for (const [a, b, half] of [[ax, bx, box.width / 2], [from[1] - box.y, to[1] - box.y, box.height / 2], [az, bz, box.depth / 2]]) {
    if (Math.abs(b - a) < 1e-12) {
      if (Math.abs(a) > half) return null;
      continue;
    }
    const [one, two] = [(-half - a) / (b - a), (half - a) / (b - a)];
    enter = Math.max(enter, Math.min(one, two));
    exit = Math.min(exit, Math.max(one, two));
  }
  return enter <= exit ? enter : null;
}

const around = (x, z, reach) => boxes.filter((box) => {
  const half = Math.hypot(box.width, box.depth) / 2 + reach;
  return Math.abs(box.x - x) < half && Math.abs(box.z - z) < half;
});

// Places where the bots can stand, from the file of routes.
function standing(random, count) {
  return Array.from({ length: count }, () => {
    const node = Math.floor(random() * routes.size);
    return { x: routes.x[node], y: routes.y[node], z: routes.z[node], verticalSpeed: 0, grounded: true, height: AGREED.height };
  });
}

// Counts how many times a rule breaks, to report all of them at the end with the first case of each.
class Report {
  rows = new Map();
  check(rule, ok, got = '') {
    const row = this.rows.get(rule) ?? { times: 0, wrong: 0, first: '' };
    row.times++;
    if (!ok && !row.wrong++) row.first = typeof got === 'function' ? got() : got;
    this.rows.set(rule, row);
  }
  end() {
    const broken = [...this.rows].filter(([, { wrong }]) => wrong).map(([rule, { times, wrong, first }]) => `${rule}: ${wrong} of ${times} wrong. First: ${first}`);
    assert(this.rows.size > 0);
    assert.equal(broken.length, 0, broken.join('\n'));
  }
}

const random = seeded(Number(process.env.SEED ?? 7919));
const at = ({ x, y, z }) => [x, y, z].map((value) => value.toFixed(2)).join(', ');
const places = standing(random, Number(process.env.PLACES ?? 4000));

// Half of the runs go towards something, because that is where faults are.
test('Running and jumping over the whole map, nobody is thrown, stuck or lost', () => {
  const report = new Report();
  for (const [i, start] of places.entries()) {
    const body = { ...start, height: i % 5 ? AGREED.height : AGREED.crouched };
    const speed = [AGREED.jog, AGREED.sprint, AGREED.hop][i % 3];
    let angle = random() * 2 * Math.PI;
    const close = around(body.x, body.z, 10);
    if (i % 2) {
      const ahead = close.filter((box) => box.y + box.height / 2 > body.y + 0.3 && box.y - box.height / 2 < body.y + 1.5 && Math.hypot(box.x - body.x, box.z - body.z) < 5);
      const goal = ahead[Math.floor(random() * ahead.length)];
      if (goal) angle = Math.atan2(body.x - goal.x, body.z - goal.z);
    }
    for (let step = 0; step < 60; step++) {
      if (step === 40) angle += random() * 2 - 1;
      if (body.height === AGREED.height && body.grounded && step % 14 === 6) jump(body);
      const before = { ...body };
      move(body, -Math.sin(angle) * speed, -Math.cos(angle) * speed, TICK, solids.near(body.x, body.z, 2.5));
      const went = Math.hypot(body.x - before.x, body.z - before.z);
      const where = () => `from ${at(before)} to ${at(body)}`;
      report.check('Nobody is thrown to another place', went <= speed * TICK + 0.1, () => `${(went * 100).toFixed(0)} cm in one step, ${where()}`);
      const inside = close.filter((box) => Math.abs(box.x - body.x) < box.width + box.depth && Math.abs(box.z - body.z) < box.width + box.depth && depth(box, body) > 0.03);
      const wall = inside.find((box) => box.y + box.height / 2 > body.y + AGREED.step + 1e-6 && box.y - box.height / 2 < body.y + 1);
      report.check('Nobody ends inside a wall', !wall, where);
      report.check('No head ends inside a ceiling', !inside.some((box) => box.y - box.height / 2 >= body.y + 1), where);
      const [from, to] = [before, body].map(({ x, y, z }) => [x, y + 1, z]);
      report.check('Nobody crosses a wall', went < 0.001 || !close.some((box) => crossing(box, from, to) !== null), where);
      report.check('Nobody falls out of the map', body.y > -8, where);
      if (body.y < -8) break;
    }
  }
  report.end();
});

// A small course with exact measurements.
const block = (x, z, width, depthZ, low, high) => ({ x, y: (low + high) / 2, z, width, height: high - low, depth: depthZ, yaw: 0, solid: true });
const ground = block(50, 50, 60, 60, -1, 0);
function run(list, { jumps = false, height = AGREED.height, speed = AGREED.jog, turn = 0, seconds = 1.2 } = {}) {
  const course = world([ground, ...list.map((box) => {
    const [x, z] = [box.x - 50, box.z - 50];
    return { ...box, x: 50 + x * Math.cos(turn) + z * Math.sin(turn), z: 50 - x * Math.sin(turn) + z * Math.cos(turn), yaw: turn };
  })]);
  const body = { x: 50, y: 0, z: 50, verticalSpeed: 0, grounded: true, height };
  let highest = 0;
  for (let i = 0; i < seconds * 60; i++) {
    if (jumps && i === 10) jump(body);
    move(body, -Math.sin(turn) * speed, -Math.cos(turn) * speed, TICK, course.near(body.x, body.z, 2.5));
    if (body.grounded) highest = Math.max(highest, body.y);
  }
  const [x, z] = [body.x - 50, body.z - 50];
  return { ahead: x * Math.sin(turn) + z * Math.cos(turn), highest };
}
test('The steps, doors, beams and walls keep their measurements', () => {
  const report = new Report();
  for (const turn of [0, 0.4, 1.1]) {
    const climbs = (high, jumps) => run([block(50, 47, 4, 3, 0, high)], { jumps, turn }).highest > 0.1;
    report.check('A 44 cm step is climbed walking and a 48 cm one is not', climbs(0.44) && !climbs(0.48), `turned ${turn}`);
    report.check('A jump reaches 1.40 m and not 1.50 m', climbs(1.4, true) && !climbs(1.5, true), `turned ${turn}`);
    const door = (width) => run([block(48 - width / 2, 48, 4, 0.5, 0, 3), block(52 + width / 2, 48, 4, 0.5, 0, 3)], { turn }).ahead < -3;
    report.check('The body fits through 74 cm and not through 60 cm', door(0.74) && !door(0.6), `turned ${turn}`);
    const under = (height) => run([block(50, 48, 4, 0.5, 1.6, 3)], { turn, height }).ahead < -3;
    report.check('Only a crouched body goes under a 1.60 m beam', under(AGREED.crouched) && !under(AGREED.height), `turned ${turn}`);
    report.check('A thin wall stops a sprint', run([block(50, 47, 4, 0.05, 0, 3)], { turn, speed: AGREED.sprint }).ahead > -3, `turned ${turn}`);
  }
  report.end();
});

test('The shots stop at the first thing in their way', () => {
  const report = new Report();
  for (let i = 0; i < 1500; i++) {
    const { x, y, z } = places[i % places.length];
    const [turn, rise] = [random() * 2 * Math.PI, (random() - 0.5) * 0.6];
    const way = [Math.cos(turn) * Math.cos(rise), Math.sin(rise), Math.sin(turn) * Math.cos(rise)];
    const from = [x, y + 1.6, z];
    const to = from.map((value, axis) => value + way[axis] * 60);
    const nearest = Math.min(1, ...boxes.map((box) => crossing(box, from, to) ?? 1)) * 60;
    const { distance } = solids.ray(...from, ...way, 60);
    report.check('A shot stops at the first thing in its way', Math.abs(distance - nearest) < 1e-3, `${distance.toFixed(2)} m and not ${nearest.toFixed(2)} m from ${at({ x, y, z })}`);
  }
  report.end();
});

test('A Piñata never enters a wall', () => {
  const report = new Report();
  for (let i = 0; i < 600; i++) {
    const { x, y, z } = places[(i * 7) % places.length];
    const flight = toss([x, y + 1.6, z], random() * 2 * Math.PI, random() * 1.6 - 0.6);
    const close = around(x, z, 30);
    if (close.some((box) => crossing(box, flight.position, flight.position) !== null)) continue;
    for (let step = 0; step < 180 && !flight.resting; step++) {
      const from = [...flight.position];
      fly(flight, TICK, solids);
      const crossed = close.some((box) => {
        const [lx, lz] = local(box, flight.position[0], flight.position[2]);
        return Math.abs(lx) < box.width / 2 && Math.abs(lz) < box.depth / 2 && Math.abs(flight.position[1] - box.y) < box.height / 2;
      });
      report.check('A Piñata never enters a wall', !crossed, () => from.map((value) => value.toFixed(2)).join(', '));
      if (crossed) break;
    }
  }
  report.end();
});
