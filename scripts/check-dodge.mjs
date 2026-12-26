import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { DODGE, Dodge, HOP } = await server.ssrLoadModule('/src/dodge.ts');
  const { move, PLAYER_RADIUS } = await server.ssrLoadModule('/src/physics.ts');
  const { buildZocalo, SPAWN } = await server.ssrLoadModule('/src/zocalo.ts');
  const box = (x, y, z, width, height, depth) => ({ x, y, z, width, height, depth, yaw: 0, solid: true });
  const floor = box(0, -0.5, 0, 100, 1, 100);
  const start = () => ({ x: 0, y: 0, z: 0, verticalSpeed: 0, grounded: true });

  function run(body, solids, fps, side, heading = 0) {
    const dodge = new Dodge();
    dodge.start(side, heading, body);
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
      assert(Math.abs(blocked.x) <= 1.5 - PLAYER_RADIUS + 1e-3, `${fps} fps, wall: ${blocked.x}`);
    }
  }

  const body = start();
  assert(!new Dodge().start(1, 0, { ...body, grounded: false }));

  const { dodge: used } = run(start(), [floor], 60, 1);
  used.rest(DODGE.cooldown - 0.1);
  assert(!used.start(1, 0, body));
  used.rest(0.11);
  assert(used.start(1, 0, body));

  // The player's hop has no wait and does not brake first.
  const hop = new Dodge();
  for (let i = 0; i < 5; i++) {
    assert(hop.hop(1, 0, body, 4.3), `Hop ${i + 1} does not start`);
    assert(!hop.hop(1, 0, body, 4.3));
    let slowest = Infinity;
    while (hop.active) {
      const { x } = hop.advance(1 / 60, body);
      move(body, x, 0, 1 / 60, [floor]);
      if (!hop.landed) slowest = Math.min(slowest, x);
    }
    assert(slowest >= 4.3 && hop.elapsed >= DODGE.duration - 0.05, `Hop: ${slowest} m/s`);
    assert(body.grounded);
  }
  assert(HOP.duration < DODGE.duration);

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
    assert(!inside(walker), `inside a wall at ${walker.x}, ${walker.z}`);
    tried++;
  }
  console.log(`Dodge correct: ${DODGE.distance} m at 20, 30, 60 and 144 frames per second, walls, wait and ${tried} dodges on the map.`);
} finally {
  await server.close();
}
