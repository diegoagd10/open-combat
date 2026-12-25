import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { DODGE, Dodge, DoubleTap } = await server.ssrLoadModule('/src/dodge.ts');
  const { move, PLAYER_RADIUS } = await server.ssrLoadModule('/src/physics.ts');
  const { buildZocalo, SPAWN } = await server.ssrLoadModule('/src/zocalo.ts');
  const box = (x, y, z, width, height, depth) => ({ x, y, z, width, height, depth, yaw: 0, solid: true });
  const floor = box(0, -0.5, 0, 100, 1, 100);
  const start = () => ({ x: 0, y: 0, z: 0, verticalSpeed: 0, grounded: true });

  const taps = new DoubleTap();
  const tap = (dodge, side, seconds, heading, body) => {
    if (taps.tap(side, seconds)) dodge.start(side, heading, body);
  };

  function run(body, solids, fps, side, heading = 0) {
    const dodge = new Dodge();
    tap(dodge, side, 1, heading, body);
    tap(dodge, side, 1 + DODGE.tapWindow * 0.8, heading, body);
    assert(dodge.active);
    let highest = body.y;
    let time = 0;
    while (dodge.active) {
      const speed = dodge.advance(1 / fps, body);
      move(body, speed.x, speed.z, 1 / fps, solids);
      highest = Math.max(highest, body.y);
      time += 1 / fps;
    }
    return { dodge, highest, time };
  }

  for (const fps of [20, 30, 60, 144]) {
    for (const side of [-1, 1]) {
      const body = start();
      const { highest, time } = run(body, [floor], fps, side);
      assert(Math.abs(body.x - side * DODGE.distance) < 0.01, `${fps} fps: ${body.x}`);
      assert(Math.abs(body.z) < 1e-6 && body.grounded && highest > 0.1 && highest < 0.25, `${fps} fps: ${highest}`);
      assert(time < DODGE.duration + 0.051);
      const blocked = start();
      run(blocked, [floor, box(side * 1.55, 1.5, 0, 0.1, 3, 20)], fps, side);
      assert(Math.abs(blocked.x) <= 1.5 - PLAYER_RADIUS + 1e-3, `${fps} fps, muro: ${blocked.x}`);
    }
  }

  const body = start();
  const dodge = new Dodge();
  tap(dodge, 1, 1, 0, body);
  tap(dodge, 1, 1 + DODGE.tapWindow + 0.05, 0, body);
  assert(!dodge.active);
  taps.forget();
  tap(dodge, 1, 2, 0, body);
  tap(dodge, -1, 2.1, 0, body);
  assert(!dodge.active);
  dodge.reset();
  taps.forget();
  tap(dodge, 1, 2, 0, { ...body, grounded: false });
  tap(dodge, 1, 2.1, 0, { ...body, grounded: false });
  assert(!dodge.active);

  const { dodge: used } = run(start(), [floor], 60, 1);
  used.rest(DODGE.cooldown - 0.1);
  tap(used, 1, 5, 0, body);
  tap(used, 1, 5.1, 0, body);
  assert(!used.active);
  used.rest(0.11);
  taps.forget();
  tap(used, 1, 6, 0, body);
  tap(used, 1, 6.1, 0, body);
  assert(used.active);

  const solids = buildZocalo().filter((item) => item.solid);
  const straight = solids.filter((item) => item.yaw === 0);
  const inside = (b) => straight.some((s) =>
    s.y + s.height / 2 > b.y + 0.45 && s.y - s.height / 2 < b.y + 1.8 && Math.abs(b.x - s.x) < s.width / 2 && Math.abs(b.z - s.z) < s.depth / 2);
  let tried = 0;
  const walker = { ...SPAWN, verticalSpeed: 0, grounded: true };
  for (let i = 0; i < 400; i++) {
    const heading = i * 2.399;
    if (!walker.grounded || walker.y < -20) Object.assign(walker, SPAWN, { verticalSpeed: 0, grounded: true });
    run(walker, solids, 60, i % 2 ? 1 : -1, heading);
    for (let k = 0; k < 90 && !walker.grounded; k++) move(walker, 0, 0, 1 / 60, solids);
    assert(!inside(walker), `dentro de un muro en ${walker.x}, ${walker.z}`);
    tried++;
  }
  console.log(`Esquive correcto: ${DODGE.distance} m a 20, 30, 60 y 144 cuadros, muros, espera y ${tried} esquives en el mapa.`);
} finally {
  await server.close();
}
