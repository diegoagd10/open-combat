// Run with node scripts/check-partida.mjs. Plays whole matches without a screen and then one in Chromium.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { PerspectiveCamera, Vector3 } from 'three';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 0, watch: null }, logLevel: 'error' });
await server.listen();
const { port } = server.httpServer.address();
let browser;

async function simulate() {
  const load = (path) => server.ssrLoadModule(path);
  const { buildZocalo, MAP_SIZE } = await load('/src/zocalo.ts');
  const { Solids } = await load('/src/partida/solidos.ts');
  const { Routes, mapSignature } = await load('/src/partida/rutas.ts');
  const { Match } = await load('/src/partida/partida.ts');
  const { RETURNS, SIZES, STANDARD, STARTS } = await load('/src/partida/datos.ts');
  const boxes = buildZocalo().filter((box) => box.solid);
  const { buffer, byteOffset, length } = fs.readFileSync('src/partida/rutas.bin');
  const { routes, signature } = Routes.decode(buffer.slice(byteOffset, byteOffset + length));
  assert.equal(signature, mapSignature(boxes), 'The map changed: run node scripts/rutas.mjs');
  for (const [x, z] of [...STARTS.flat(), ...RETURNS]) assert(routes.nearest(x, 0.15, z) >= 0, `Isolated point: ${x}, ${z}`);

  const solids = new Solids(boxes, MAP_SIZE.width, MAP_SIZE.depth);
  for (const [side, spots] of STARTS.entries()) {
    assert.equal(spots.length, Math.max(...SIZES), `Side ${side} does not have a start for everyone`);
    for (const [i, [x, z]] of spots.entries()) {
      for (const [ox, oz] of spots.slice(i + 1)) assert(Math.hypot(x - ox, z - oz) > 1.6, `Two starts are too close: ${x}, ${z}`);
    }
  }
  const matches = [['Fácil'], ['Normal'], ['Difícil'], ['Normal', 1, 1], ['Normal', 2, 3], ['Difícil', 8, 5]];
  for (const [seed, [difficulty, size, lives = STANDARD.lives]] of matches.entries()) {
    let state = (seed + 1) * 7919;
    const random = () => {
      state = (state * 48271) % 2147483647;
      return state / 2147483647;
    };
    const match = new Match(solids, routes, { team: 'red', weapons: ['colibri', 'jaguar'], difficulty, size, lives, south: seed % 2 === 1, human: false, random });
    assert.equal(match.fighters.length, (size ?? STANDARD.size) * 2);
    assert(new Set(match.fighters.map(({ name }) => name)).size === match.fighters.length, 'Two fighters share a name');
    let downs = 0;
    let moved = 0;
    const stays = match.fighters.map(() => ({ x: 0, z: 0, since: 0 }));
    while (match.phase !== 'over') {
      const before = match.fighters.map(({ body: { x, z }, alive }) => [x, z, alive]);
      match.step();
      match.fighters.forEach(({ body, alive }, i) => {
        const [x, z, was] = before[i];
        if (alive && was && Math.hypot(body.x - x, body.z - z) > 1) moved++;
      });
      for (const [fighter, { path }] of match.brains) {
        const stay = stays[fighter.id];
        const { x, z } = fighter.body;
        if (!path || !fighter.alive || Math.hypot(x - stay.x, z - stay.z) > 1.5) Object.assign(stay, { x, z, since: match.time });
        assert(match.time - stay.since < 20, `${difficulty}: a bot walks in the same place, at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      }
      downs += match.events.filter(({ type }) => type === 'down').length;
      match.events = [];
      assert(match.time < 900, `${difficulty}: the match does not end`);
    }
    const lost = match.fighters.reduce((sum, { lives }) => sum + match.lives - lives, 0);
    assert.equal(lost, downs, `${difficulty}: lives and takedowns do not match`);
    assert.equal(moved, 0, `${difficulty}: a bot got stuck`);
    if (match.winner) assert(match.fighters.filter(({ team }) => team !== match.winner).every(({ out }) => out));
    console.log(`${match.size} vs ${match.size}, ${lives} lives, ${difficulty}: winner ${match.winner ?? 'nobody'} in ${match.time.toFixed(0)} s with ${downs} takedowns.`);
  }
}

// Bots go around the player without overlapping, both when the player stands still at the start and when running into them.
async function crowd() {
  const load = (path) => server.ssrLoadModule(path);
  const { buildZocalo, MAP_SIZE } = await load('/src/zocalo.ts');
  const { Solids } = await load('/src/partida/solidos.ts');
  const { Routes } = await load('/src/partida/rutas.ts');
  const { Match } = await load('/src/partida/partida.ts');
  const { buffer, byteOffset, length } = fs.readFileSync('src/partida/rutas.bin');
  const { routes } = Routes.decode(buffer.slice(byteOffset, byteOffset + length));
  const solids = new Solids(buildZocalo().filter((box) => box.solid), MAP_SIZE.width, MAP_SIZE.depth);
  let least = Infinity;
  for (let seed = 1; seed <= 24; seed++) {
    let state = seed * 7919;
    const random = () => {
      state = (state * 48271) % 2147483647;
      return state / 2147483647;
    };
    const match = new Match(solids, routes, { team: 'red', weapons: ['colibri', 'jaguar'], difficulty: 'Normal', south: seed % 2 === 0, human: true, random });
    const { player } = match;
    const mates = match.team('red').filter((mate) => mate !== player);
    const beside = new Map();
    while (match.time < 12 && player.alive) {
      if (seed % 3 === 0) {
        const { x, z } = mates[0].body;
        player.look.yaw = Math.atan2(player.body.x - x, player.body.z - z);
        player.intent = { ...player.intent, forward: 1, sprint: true };
      }
      match.step();
      match.events = [];
      for (const mate of mates) {
        if (!mate.alive || Math.abs(mate.body.y - player.body.y) > 1.2) continue;
        const distance = Math.hypot(mate.body.x - player.body.x, mate.body.z - player.body.z);
        least = Math.min(least, distance);
        const time = distance < 1.3 && seed % 3 ? (beside.get(mate) ?? 0) + 1 / 60 : 0;
        beside.set(mate, time);
        assert(time < 4, `${mate.name} stays stuck to the player`);
      }
    }
  }
  assert(least > 0.7, `A teammate overlaps the player: ${least.toFixed(2)} m between them`);
  console.log(`Teammates ${least.toFixed(2)} m or more from the player.`);
}

// Puts the camera all over the map and checks that it does not enter the walls or end up behind the back.
async function frame() {
  const load = (path) => server.ssrLoadModule(path);
  const { buildZocalo, MAP_SIZE } = await load('/src/zocalo.ts');
  const { Solids } = await load('/src/partida/solidos.ts');
  const { Routes } = await load('/src/partida/rutas.ts');
  const { ShoulderCamera } = await load('/src/partida/camara.ts');
  const { VIEW } = await load('/src/partida/datos.ts');
  const solids = new Solids(buildZocalo().filter((box) => box.solid), MAP_SIZE.width, MAP_SIZE.depth);
  const { buffer, byteOffset, length } = fs.readFileSync('src/partida/rutas.bin');
  const { routes } = Routes.decode(buffer.slice(byteOffset, byteOffset + length));
  const camera = new PerspectiveCamera(VIEW.walk.lens, 16 / 9, 0.05, 600);
  const shoulder = new ShoulderCamera(camera, solids);
  const inside = ({ x, y, z }) => solids.near(x, z, 0.1).some((box) => {
    const [dx, dz] = [x - box.x, z - box.z];
    const [cos, sin] = [Math.cos(box.yaw ?? 0), Math.sin(box.yaw ?? 0)];
    return Math.abs(dx * cos - dz * sin) < box.width / 2 && Math.abs(dx * sin + dz * cos) < box.depth / 2 && Math.abs(y - box.y) < box.height / 2;
  });
  // Walks along the columns of the Portales: it must not switch shoulders at each one.
  for (const x of [34.6, 34.2]) {
    shoulder.cut();
    let before = null;
    let swaps = 0;
    let jump = 0;
    for (let z = 83; z > 49; z -= 4.3 / 60) {
      shoulder.look(new Vector3(x, 0.15, z), 0, 0, false, 1 / 60);
      shoulder.follow(VIEW.walk, 1 / 60);
      const aside = camera.position.x - x;
      if (before !== null) {
        if (Math.sign(aside) !== Math.sign(before)) swaps++;
        jump = Math.max(jump, Math.abs(aside - before));
      }
      before = aside;
    }
    assert(swaps <= 1, `The camera switches shoulders ${swaps} times next to the columns`);
    assert(jump < 0.06, `The camera jumps ${jump.toFixed(2)} m in one frame next to the columns`);
  }
  let total = 0;
  let covered = 0;
  let hidden = 0;
  for (let node = 0; node < routes.size; node += 29) {
    const place = new Vector3(routes.x[node], routes.y[node], routes.z[node]);
    for (let turn = 0; turn < 8; turn++) {
      for (const pitch of [-0.9, 0, 0.7]) {
        for (const [stance, crouched] of [[VIEW.walk, false], [VIEW.aim, false], [VIEW.walk, true]]) {
          shoulder.cut();
          for (let i = 0; i < 2; i++) {
            shoulder.look(place, (turn * Math.PI) / 4 + 0.1, pitch, crouched, 10);
            if (shoulder.follow(stance, 10) && i) hidden++;
          }
          camera.fov = stance.lens;
          camera.updateProjectionMatrix();
          camera.updateMatrixWorld();
          for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            const corner = new Vector3(x, y, -1).unproject(camera);
            assert(!inside(corner), `The camera enters a wall at ${place.toArray().map((n) => n.toFixed(1))}`);
          }
          total++;
          const aside = Math.abs((camera.position.x - place.x) * Math.cos(camera.rotation.y) - (camera.position.z - place.z) * Math.sin(camera.rotation.y));
          if (aside < 0.25) covered++;
        }
      }
    }
  }
  assert(covered / total < 0.002, `The back covers the crosshair in ${covered} of ${total} views`);
  console.log(`Camera clear of walls in ${total} views: ${covered} with the back over the crosshair and ${hidden} without the character for lack of space.`);
}

// Walls, reloading in the middle of a sprint and the 2 s of protection, without a browser.
async function movement() {
  const { Fighter, still } = await server.ssrLoadModule('/src/partida/combatiente.ts');
  const { SPEEDS } = await server.ssrLoadModule('/src/partida/datos.ts');
  const { Match } = await server.ssrLoadModule('/src/partida/partida.ts');
  const { buildZocalo, MAP_SIZE } = await server.ssrLoadModule('/src/zocalo.ts');
  const { Solids } = await server.ssrLoadModule('/src/partida/solidos.ts');
  const { Routes } = await server.ssrLoadModule('/src/partida/rutas.ts');
  const solids = new Solids(buildZocalo().filter((box) => box.solid), MAP_SIZE.width, MAP_SIZE.depth);
  const { buffer, byteOffset, length } = fs.readFileSync('src/partida/rutas.bin');
  const { routes } = Routes.decode(buffer.slice(byteOffset, byteOffset + length));
  const box = (x, y, z, width, height, depth) => ({ x, y, z, width, height, depth, yaw: 0, solid: true });
  const floor = box(0, -0.5, 0, 200, 1, 200);
  const run = (fighter, solids, seconds, yaw, reload = false) => {
    for (let i = 0; i < seconds * 60; i++) {
      fighter.intent = { ...still(), forward: 1, sprint: true, reload: reload && i === 0 };
      fighter.look.yaw = yaw;
      fighter.step(1 / 60, solids);
    }
    return Math.hypot(fighter.velocity.x, fighter.velocity.z);
  };
  const runner = (x, z, yaw) => {
    const fighter = new Fighter(0, 'red', 'Test', ['colibri', 'jaguar']);
    fighter.human = true;
    fighter.place(x, 0, z, yaw);
    return fighter;
  };
  const wall = [floor, box(0, 1.5, -3, 100, 3, 0.4)];
  for (const degrees of [0, 10, 20]) {
    const yaw = (degrees * Math.PI) / 180;
    const fighter = runner(0, 0, yaw);
    assert(run(fighter, wall, 2, yaw) < 0.05, `It drifts along a wall at ${degrees} degrees`);
    assert(Math.abs(fighter.facing - yaw) < 0.05, 'It turns away from the wall');
  }
  assert(run(runner(0, 0, 1.05), wall, 2, 1.05) > 5, 'It does not run along a wall');
  const door = [floor, box(-5.6, 1.5, -3, 10, 3, 0.4), box(5.6, 1.5, -3, 10, 3, 0.4)];
  for (const x of [0, 0.3, 0.5]) {
    const fighter = runner(x, 0, 0);
    run(fighter, door, 2, 0);
    assert(fighter.body.z < -4, `It gets stuck at the door, ${x} m from the middle`);
  }
  const loader = runner(0, 90, 0);
  loader.ammo[0] = 3;
  run(loader, [floor], 0.5, 0);
  assert(Math.abs(run(loader, [floor], 1, 0, true) - SPEEDS.jog) < 0.1, 'It does not jog while it reloads');
  assert(run(loader, [floor], 2.5, 0) > SPEEDS.sprint - 0.1 && loader.ammo[0] === 40, 'It does not sprint again after the reload');

  const match = new Match(solids, routes, { team: 'red', weapons: ['colibri', 'jaguar'], difficulty: 'Normal', south: false, human: true, random: () => 0.5 });
  const { player } = match;
  const rival = match.fighters[4];
  const shot = () => {
    player.place(96, 0.15, 128, 0);
    rival.place(96, 0.15, 122, Math.PI);
    match.shoot(rival, new Set(match.fighters));
    return player.health;
  };
  player.revive(96, 0.15, 128, 0);
  for (let i = 0; i < 115; i++) player.step(1 / 60, solids.near(96, 128, 2.5));
  assert.equal(shot(), 100, 'A shot hurts during the protection');
  for (let i = 0; i < 10; i++) player.step(1 / 60, solids.near(96, 128, 2.5));
  assert(shot() < 100, 'The protection lasts more than 2 s');
  console.log('Walls, reload while sprinting and 2 s of protection correct.');
}

function apart() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'play'], { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('The match in Chromium fails'))));
  });
}

async function play() {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.addInitScript(() => localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' })));
  await page.goto(`http://127.0.0.1:${port}/partida.html?prueba`);
  await page.locator('body[data-ready]').waitFor({ timeout: 60000 });
  const go = page.locator('#go');
  const advance = (seconds) => page.evaluate((frames) => {
    for (let i = 0; i < frames; i++) prueba.frame(1 / 60);
  }, Math.round(seconds * 60));
  const look = () => page.evaluate(() => {
    const { match } = prueba;
    const { body, held, ammo, slot, crouched, health, lives, alive, downs } = match.player;
    return { ...body, held, ammo: ammo[slot], crouched, health, lives, alive, downs, time: match.time, phase: match.phase };
  });
  const hold = async (keys, seconds) => {
    for (const key of keys) await page.keyboard.down(key);
    await advance(seconds);
    for (const key of keys) await page.keyboard.up(key);
  };
  await page.evaluate(() => prueba.manual());
  // The mouse does not move the view until the browser answers, and if it says no, the next click asks again.
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas');
    window.asked = 0;
    canvas.requestPointerLock = () => new Promise((_, refuse) => {
      window.asked++;
      window.refuse = () => refuse(new Error('No capture'));
    });
  });
  const view = () => page.evaluate(() => [prueba.controls.yaw, prueba.controls.pitch]);
  await go.click();
  const first = await view();
  await page.mouse.move(500, 20);
  assert.deepEqual(await view(), first, 'The view moves before the mouse is captured');
  await page.evaluate(() => window.refuse());
  await page.mouse.move(320, 180);
  assert.notDeepEqual(await view(), first, 'Without the capture it is not possible to look around');
  await page.mouse.down();
  await page.mouse.up();
  assert.equal(await page.evaluate(() => window.asked), 2, 'The click does not ask for the mouse again');
  await page.evaluate(() => {
    window.refuse();
    delete document.querySelector('canvas').requestPointerLock;
  });
  await hold(['KeyW'], 1);
  assert.equal((await look()).z, 44, 'It moves too early');
  await advance(2.2);
  assert.equal((await look()).phase, 'playing');

  // The others stay still, to measure only the player.
  await page.evaluate(() => {
    const { match, controls } = prueba;
    match.brains.clear();
    match.fighters.forEach((fighter, i) => {
      fighter.place(i ? 80 + i * 3 : 96, 0.15, i ? 164 : 128, 0);
    });
    match.fighters[4].place(96, 0.15, 118, Math.PI);
    controls.face(0);
  });
  let before = await look();
  await hold(['KeyD'], 1);
  let now = await look();
  assert(now.x - before.x > 3.8 && now.x - before.x < 4.5, `Jog: ${now.x - before.x} m`);
  before = now;
  await hold(['KeyA'], (before.x - 96) / 4.3);
  before = await look();
  await hold(['KeyS'], 1);
  now = await look();
  assert(now.z - before.z > 3.8, `Backwards: ${now.z - before.z} m`);
  before = now;
  await hold(['KeyW', 'ShiftLeft'], 0.6);
  now = await look();
  assert(before.z - now.z > 4, `Sprint: ${before.z - now.z} m`);
  await page.keyboard.press('Space');
  await advance(0.3);
  assert((await look()).y > now.y + 0.8, 'It does not jump');
  await advance(1);
  await page.keyboard.press('KeyC');
  await advance(0.2);
  assert((await look()).crouched, 'It does not crouch');
  await page.keyboard.press('KeyC');
  before = await look();
  await page.keyboard.down('ControlLeft');
  await hold(['KeyW'], 0.3);
  assert((await look()).crouched, 'Control does not crouch');
  await page.keyboard.down('KeyW');
  await page.keyboard.up('ControlLeft');
  await advance(0.2);
  assert(!(await look()).crouched, 'It stays crouched after letting go of Control');
  await page.keyboard.up('KeyW');
  // Each Space with D hops to the right, also right after another hop and while aiming.
  for (const aiming of [false, true]) {
    if (aiming) await page.mouse.down({ button: 'right' });
    await advance(0.5);
    await page.keyboard.down('KeyD');
    for (let i = 0; i < 3; i++) {
      before = await look();
      await page.keyboard.press('Space');
      await advance(0.52);
      now = await look();
      assert(Math.abs(now.x - before.x - 3) < 0.4, `Hop ${i + 1}, aiming ${aiming}: ${now.x - before.x} m`);
    }
    await page.keyboard.up('KeyD');
    if (aiming) await page.mouse.up({ button: 'right' });
  }
  // With W held too, it is a normal jump.
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyD');
  await page.keyboard.press('Space');
  await advance(0.3);
  assert((await look()).y > now.y + 0.8, 'W, D and Space do not jump');
  await page.keyboard.up('KeyD');
  await page.keyboard.up('KeyW');
  await advance(1);

  // Aims at a rival and shoots until they go down.
  await page.evaluate(() => {
    prueba.match.player.place(96, 0.15, 126, 0);
    prueba.controls.face(0);
  });
  await page.mouse.move(320, 180);
  await page.mouse.down({ button: 'right' });
  await advance(0.5);
  await page.evaluate(() => {
    const { match, camera, controls } = prueba;
    for (let i = 0; i < 5; i++) {
      const { x, y, z } = match.fighters[4].body;
      const [dx, dy, dz] = [x - camera.position.x, y + 1.1 - camera.position.y, z - camera.position.z];
      controls.yaw = Math.atan2(-dx, -dz);
      controls.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      prueba.frame(1 / 60);
    }
  });
  await page.mouse.down();
  await advance(1);
  await page.mouse.up();
  await page.mouse.up({ button: 'right' });
  now = await look();
  assert(now.ammo < 40 && now.downs === 1, `Disparo: ${JSON.stringify(now)}`);
  await page.keyboard.press('KeyR');
  await advance(3);
  assert.equal((await look()).ammo, 40, 'It does not reload');
  await page.keyboard.press('Digit2');
  await advance(2.2);
  assert.equal((await look()).held, 'jaguar', 'It does not switch weapons');
  // The wheel also switches while Control crouches, without zooming the page.
  await page.evaluate(() => window.addEventListener('wheel', (event) => (window.wheel = [event.ctrlKey, event.defaultPrevented])));
  for (const held of ['colibri', 'jaguar']) {
    await page.keyboard.down('ControlLeft');
    await page.mouse.wheel(0, 100);
    await page.waitForFunction(() => window.wheel);
    assert.deepEqual(await page.evaluate(() => window.wheel), [true, true], 'Control and the wheel zoom the page');
    await advance(2.2);
    const crouching = await look();
    assert(crouching.crouched && crouching.held === held, 'The wheel does not switch weapons while crouched');
    await page.evaluate(() => (window.wheel = null));
    await page.keyboard.up('ControlLeft');
  }
  await advance(0.3);

  // With a wall on the right the camera switches shoulders, and the shot still lands on the crosshair.
  await page.evaluate(() => {
    const { match, controls } = prueba;
    match.player.place(114.65, 0.15, 118, 0);
    match.fighters[5].place(114.2, 0.15, 111, Math.PI);
    controls.face(0);
  });
  await page.mouse.down({ button: 'right' });
  await advance(0.8);
  await page.evaluate(() => {
    const { match, camera, controls } = prueba;
    for (let i = 0; i < 10; i++) {
      const { x, y, z } = match.fighters[5].body;
      const [dx, dy, dz] = [x - camera.position.x, y + 1.1 - camera.position.y, z - camera.position.z];
      controls.yaw = Math.atan2(-dx, -dz);
      controls.pitch = Math.atan2(dy, Math.hypot(dx, dz));
      prueba.frame(1 / 60);
    }
  });
  assert(await page.evaluate(() => prueba.camera.position.x < prueba.match.player.body.x - 0.25), 'The camera does not switch shoulders');
  await page.mouse.down();
  await advance(0.1);
  await page.mouse.up();
  await page.mouse.up({ button: 'right' });
  assert(await page.evaluate(() => prueba.match.fighters[5].health < 100), 'The shot does not land on the crosshair next to a wall');
  await page.evaluate(() => {
    prueba.match.player.place(96, 0.15, 126, 0);
    prueba.controls.face(0);
  });
  await advance(1);

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Resume' }).waitFor();
  before = await look();
  await advance(1);
  assert.equal((await look()).time, before.time, 'The pause does not stop the match');
  await go.click();
  await hold(['KeyS'], 0.5);
  now = await look();
  assert(now.time > before.time && now.z > before.z + 1.5, 'It is not possible to walk after resuming');
  await page.keyboard.down('KeyG');
  await advance(0.8);
  assert(await page.evaluate(() => prueba.match.player.toss !== null), 'Holding G does not raise the arm');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await advance(1);
  assert(await page.evaluate(() => prueba.match.player.toss === null && prueba.match.player.grenades === 2), 'Leaving the window throws the Piñata');
  await page.keyboard.up('KeyG');

  const fall = (who) => page.evaluate((who) => {
    const { match } = prueba;
    for (const fighter of match.fighters.filter((fighter) => (who === 'player' ? fighter === match.player : fighter.team !== match.player.team))) {
      if (who !== 'player') fighter.lives = 1;
      fighter.protection = 0;
      if (fighter.alive) fighter.hurt(100, 0);
    }
  }, who);
  await fall('player');
  await advance(4);
  assert(await page.locator('#watching').isVisible(), 'The teammates are not shown');
  await advance(24);
  assert.equal((await look()).alive, false);
  await advance(3);
  now = await look();
  assert(now.alive && now.lives === 1 && now.health === 100, 'It does not revive after 30 s');
  await fall('rivals');
  await advance(0.1);
  assert.equal((await look()).phase, 'over');
  await advance(4);
  assert.equal(await page.locator('#title').textContent(), 'Victory');
  assert(await page.locator('#results').isVisible());
  await go.click();
  now = await look();
  assert(now.phase === 'countdown' && now.lives === 2, 'Another match does not start');

  // Firefox has no keyboard lock, and there holding Control and W closes the game. Only C crouches.
  const other = await browser.newPage({ viewport: { width: 640, height: 360 } });
  other.on('pageerror', (error) => errors.push(error.message));
  await other.addInitScript(() => {
    Object.defineProperty(navigator, 'keyboard', { value: undefined });
    Object.defineProperty(navigator, 'platform', { value: 'Win32' });
    localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
    localStorage.setItem('open-combat.partida', JSON.stringify({ size: 8, lives: 5 }));
  });
  await other.goto(`http://127.0.0.1:${port}/partida.html?prueba`);
  await other.locator('body[data-ready]').waitFor({ timeout: 90000 });
  assert.match(await other.locator('#help').textContent(), /· press C to crouch/);
  await other.evaluate(() => prueba.manual());
  await other.locator('#go').click();
  await other.evaluate(() => {
    for (let i = 0; i < 240; i++) prueba.frame(1 / 60);
  });
  assert.deepEqual(await other.evaluate(() => [prueba.match.fighters.length, prueba.match.player.lives, document.querySelectorAll('#teams i').length]), [16, 5, 16]);
  assert.match(await other.locator('#kicker').textContent(), /8 VS 8/);
  for (const [key, crouched] of [['ControlLeft', false], ['KeyC', true]]) {
    await other.keyboard.down(key);
    assert.equal(await other.evaluate(() => {
      for (let i = 0; i < 12; i++) prueba.frame(1 / 60);
      return prueba.match.player.crouched;
    }), crouched, `${key} without keyboard lock`);
    await other.keyboard.up(key);
  }
  await other.evaluate(() => {
    for (const fighter of prueba.match.team('serpiente')) {
      fighter.lives = 1;
      fighter.protection = 0;
      if (fighter.alive) fighter.hurt(100, 0);
      fighter.lives = 0;
    }
    for (let i = 0; i < 300; i++) prueba.frame(1 / 60);
  });
  assert.equal(await other.locator('#title').textContent(), 'Victory');
  for (const [width, height] of [[1280, 720], [1366, 650], [1440, 780], [1920, 1080]]) {
    await other.setViewportSize({ width, height });
    for (const id of ['#title', '#go']) {
      const { y, height: tall } = await other.locator(id).boundingBox();
      assert(y >= 0 && y + tall <= height, `${id} is out of sight at ${width} x ${height}`);
    }
  }
  assert.deepEqual(errors, []);
  console.log('Walking, sprinting, jumping, crouching, dodging, shooting, reloading, switching, pausing, dying, reviving and winning correct.');
}

try {
  if (process.argv[2] === 'play') await play();
  else await Promise.all([simulate(), crowd(), frame(), movement(), apart()]);
} finally {
  await browser?.close();
  await server.close();
}
