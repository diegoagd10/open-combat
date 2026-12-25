// Run after npm run build. Uses a private Chromium profile and a local Vite preview.
import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

// Map coordinates in metres. Each row starts with the player and three teammates.
const locations = {
  plaza: [
    [94.1, 121.56], [90.73, 116.77], [97.18, 116.81], [95.03, 116.53],
    [89.55, 110.03], [93, 110.41], [95.54, 110.85], [97.73, 111.18],
  ],
  catedral: [
    [90.37, 50.65, 0], [87.32, 46.48], [92.74, 46.41], [89.68, 44.88],
    [86.31, 39.9], [88.7, 40.72], [91.27, 39.55], [93.84, 40.68],
  ],
  sagrario: [
    [119.45, 49.85, 0], [116.25, 45.52], [120.78, 46.24], [118.23, 44.59],
    [115.41, 39.91], [117.81, 40.5], [120.27, 39.46], [123.61, 40.23],
  ],
};

const sweepOnly = process.env.SWEEP === '1';
const passes = sweepOnly ? 1 : Number(process.env.PASSES ?? 3);
const qualities = { Low: 'Baja', Medium: 'Media', High: 'Alta' };
assert(Number.isInteger(passes) && passes > 0, 'PASSES must be a positive integer');
if (process.env.LEVEL) assert(Object.hasOwn(qualities, process.env.LEVEL), 'Choose Low, Medium or High');
if (process.env.AREA) assert(Object.hasOwn(locations, process.env.AREA), 'Unknown AREA');
const native = process.env.NATIVE === '1';
// Optional reference builds get their own local preview and an equal number
// of first, middle and last runs across the three passes.
const servers = [];
async function serve(label, dir) {
  if (!dir) return;
  const server = await preview({
    configFile: false, logLevel: 'error',
    build: { outDir: path.resolve(dir) },
    preview: {
      host: '127.0.0.1', port: 0,
      headers: { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' },
    },
  });
  servers.push({ label, server });
}

// A separate pass counts geometry after streaming, without timing extra renders.
// The regular camera can still hide a teammate or the avatar against a wall.
async function sweep(page) {
  await page.evaluate(() => {
    const t = window.prueba;
    t.frame(1 / 60);
    t.draw();
  });
  // A render can trigger a high-detail request after the page reached network idle.
  // Allow the first spawn to settle before moving to the other parts of the map.
  await page.waitForTimeout(1300);
  await page.waitForLoadState('networkidle');
  const { bytes, buildings } = await page.evaluate(() => {
    const t = window.prueba;
    const bytes = ['navigation', 'resource'].flatMap((type) => performance.getEntriesByType(type))
      .reduce((sum, resource) => sum + resource.decodedBodySize, 0);
    const buildings = [];
    const { renderer, controls, match } = t;
    const render = renderer.render;
    renderer.render = (scene, ...args) => {
      renderer.render = render;
      window.mapScene = scene;
      scene.traverse((object) => {
        if (object.isGroup && object.name.endsWith('-lejos')) buildings.push(object.name.slice(0, -6));
      });
      render.call(renderer, scene, ...args);
    };
    t.draw();
    const shadow = renderer.shadowMap.render.bind(renderer.shadowMap);
    let shadowCalls = 0;
    renderer.shadowMap.render = (...args) => {
      shadow(...args);
      shadowCalls = renderer.info.render.calls;
    };
    const close = [[0, 0], [-2.2, 3], [2.2, 3], [-0.7, 3.3], [0.8, 3.3], [-1.6, 5], [0, 5], [1.6, 5]];
    const spread = [[0, 0], [-3.1, 4.1], [3.05, 4.25], [-0.7, 5.8], [1.5, 7.2], [-4.3, 10.6], [0.3, 12.3], [4.3, 14.7]];
    const fixed = {
      Plaza: [[93, 121], [98.4, 121], [92, 118], [99, 118], [91, 115], [94, 114], [100, 115]],
      Atrium: [[111, 40.1], [116.1, 40.1], [113.45, 39], [110, 38], [117, 38.63], [113.5, 35], [113, 37.3]],
      Sagrario: [[119.8, 39.3], [123.7, 39.3], [121, 38.4], [122.2, 37.2], [120, 35.1], [122, 34], [124.4, 33]],
    };
    window.view = ([name, x, z, yaw, y = 0.15], tight, heading) => {
      match.time = -800;
      yaw += heading * Math.PI / 4;
      controls.face(yaw);
      controls.pitch = 0.045;
      match.fighters.forEach((fighter, i) => {
        const [side, front] = (tight ? close : spread)[i];
        const [px, pz] = (!tight && fixed[name]?.[i - 1]) || [
          x + Math.cos(yaw) * side - Math.sin(yaw) * front,
          z - Math.sin(yaw) * side - Math.cos(yaw) * front,
        ];
        fighter.place(px, y, pz, yaw + (i > 3 ? Math.PI : 0));
        t.figures().get(fighter).reset();
      });
      for (let i = 0; i < 5; i++) t.frame(1 / 60);
      t.draw();
      const { triangles, calls } = renderer.info.render;
      return { name, heading, tight, triangles, calls: calls - shadowCalls };
    };
    for (const [x, z] of [[18, 150], [18, 25], [18, 80], [66, 150], [116, 160], [158, 78],
      [90, 29], [121.5, 34], [170, 16], [91, 112], [41, 60]]) window.view(['Load', x, z, 0], false, 0);
    return { bytes, buildings };
  });
  await page.waitForFunction((names) => names.every((name) => window.mapScene.getObjectByName(name)), buildings);
  await page.waitForLoadState('networkidle');
  const views = await page.evaluate(() => {
    const east = -Math.PI / 2, west = -east;
    const positions = [
      ['Plaza', 96, 126, 0], ['Atrium', 113.5, 44, 0], ['Catedral', 94.1, 41, 0], ['Sagrario', 121.5, 40.7, 0],
      ['Tianguis', 86, 82, west], ['Mast', 93, 93.2, 0, 1.95], ['Ruinas', 173, 16, west, 4.15], ['Pit', 164, 10, 3 * west, -1.35],
      ['Palacio Nacional', 150, 99, west], ['Passage', 113.4, 30, 0], ['Nave', 89, 26, 0], ['Gallery', 122, 21, west, 4.15],
      ['Stalls', 111, 94, -0.11], ['Upper bridge', 143, 16, east, 4.15], ['Center', 95.9, 101, 0], ['East', 142, 62, 0, 0],
      ['Subway', 66, 127, 0, -3.75], ['Balcony', 148.9, 100, west, 4.15], ['South', 96, 150, 0], ['Arch', 33, 81, 0],
    ];
    return positions.flatMap((p) => [false, true].flatMap((tight) =>
      Array.from({ length: 8 }, (_, i) => window.view(p, tight, i))));
  });
  const max = (key) => Math.max(...views.map((v) => v[key]));
  return { bytes, triangles: max('triangles'), calls: max('calls'), views };
}

async function run(browser, server, quality, name, sample) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.url()); });
  await page.addInitScript((setting) => {
    localStorage.setItem('open-combat.settings', JSON.stringify({ quality: setting }));
    sessionStorage.setItem('open-combat-entrada', '1');
  }, qualities[quality]);
  if (sweepOnly) await page.addInitScript(() => {
    let seed = 31827;
    Math.random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  });
  await page.goto(new URL('partida.html?prueba', server.resolvedUrls.local[0]).href);
  await page.waitForFunction(() => document.body.dataset.ready, undefined, { timeout: 90000 });
  const info = await page.evaluate(({ sample, native, sweepOnly }) => {
    const t = window.prueba, renderer = t.renderer;
    t.manual();
    // The match captures Math.random in its constructor. Separate its stream
    // from Three.js UUIDs and particle effects once the start button is pressed.
    const next = (state) => () => (state = state * 48271 % 2147483647) / 2147483647;
    let decisions = next(1);
    if (!sweepOnly) Math.random = () => decisions();
    window.startSample = () => {
      decisions = next(31827 + 137 * sample);
      Math.random = next(2347 + sample);
    };
    if (native) renderer.setPixelRatio(1);
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
      multiDraw: !!gl.getExtension('WEBGL_multi_draw'),
    };
  }, { sample, native, sweepOnly });
  assert(info.gpu && !/swiftshader|llvmpipe|software|lavapipe/i.test(info.gpu), 'A hardware WebGL renderer is required');
  assert.deepEqual([info.width, info.height], quality === 'Low' && !native ? [1440, 810] : [1920, 1080]);
  await page.locator('#go').click();
  if (sweepOnly) {
    const totals = await sweep(page);
    assert.deepEqual(errors, []);
    await page.close();
    return { quality, ...info, ...totals };
  }
  await page.evaluate((seats) => {
    const t = window.prueba;
    window.startSample();
    if (t.match.fighters.length !== 8 || t.match.brains.size !== 7) throw new Error('Expected one player and seven bots');
    t.controls.face(0);
    t.controls.pitch = 0.045;
    t.match.fighters.forEach((actor, i) => {
      const [x, z, y = 0.15] = seats[i];
      actor.place(x, y, z, i < 4 ? 0 : Math.PI);
      t.figures().get(actor).reset();
    });
    for (let i = 0; i < 6; i++) t.frame(1 / 60);
    t.draw();
  }, locations[name]);
  await page.waitForLoadState('networkidle');
  const results = await page.evaluate(async () => {
    const { match, renderer, frame, draw, figures } = window.prueba;
    const gl = renderer.getContext(), pixel = new Uint8Array(4);
    const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const next = () => new Promise(requestAnimationFrame);
    const now = () => performance.now();
    // Warm the streamed buildings and materials. No simulation ticks during warmup.
    for (let i = 0; i < 30; i++) {
      await next();
      frame(0);
      draw();
    }
    let shadowCalls = 0, botTime = 0, botTicks = 0, ticks = 0, pathTime = 0;
    const shadow = renderer.shadowMap.render.bind(renderer.shadowMap);
    renderer.shadowMap.render = (...args) => {
      shadow(...args);
      shadowCalls = renderer.info.render.calls;
    };
    // Include the shared pathfinding budget and all seven decision makers.
    function meter(object, method) {
      const original = object[method].bind(object);
      object[method] = (amount) => {
        const start = now();
        const result = original(amount);
        const elapsed = now() - start;
        botTime += elapsed;
        if (method === 'work') pathTime += elapsed;
        if (method === 'think') botTicks++;
        else ticks++;
        return result;
      };
    }
    meter(match.paths, 'work');
    for (const brain of match.brains.values()) meter(brain, 'think');
    const rows = [];
    draw();
    sync();
    let last = now();
    const start = last;
    while (now() - start < 12000) {
      await next();
      const stamp = now(), dt = stamp - last;
      last = stamp;
      botTime = shadowCalls = ticks = pathTime = 0;
      frame(Math.min(dt / 1000, 0.1));
      if (match.fighters.some((f) => !f.alive) || match.time > 5) break;
      draw();
      const { triangles, calls } = renderer.info.render;
      const visible = [...figures().values()].filter((f) => f.root.visible).length;
      rows.push({ time: match.time, dt, triangles, calls: calls - shadowCalls, botTime, pathTime, ticks, visible });
    }
    sync();
    const end = now();
    const percentile = (data, p) => data.sort((a, b) => a - b)[Math.ceil(p * data.length) - 1];
    function summarize(list) {
      if (!list.length) throw new Error('Empty sample');
      const peak = list.reduce((a, b) => a.botTime >= b.botTime ? a : b);
      const total = list.reduce((s, r) => s + r.dt, 0);
      return {
        frames: list.length, ms: total, fps: 1000 * list.length / total,
        p95: percentile(list.map((r) => r.dt), 0.95),
        triangles: Math.max(...list.map((r) => r.triangles)),
        calls: Math.max(...list.map((r) => r.calls)),
        visible: Math.min(...list.map((r) => r.visible)),
        bots: list.reduce((s, r) => s + r.botTime, 0) / list.length,
        bot95: percentile(list.map((r) => r.botTime), 0.95),
        botMax: peak.botTime, peakTime: peak.time, peakTicks: peak.ticks, pathsAtPeak: peak.pathTime,
        overBudget: list.filter((r) => r.botTime > 2).length,
        slowFrames: list.filter((r) => r.dt > 1000 / 60).length,
      };
    }
    return {
      grouped: summarize(rows.filter((r) => r.time < 0)),
      playing: summarize(rows.filter((r) => r.time >= 0)),
      seconds: (end - start) / 1000, botTicks, errors: gl.getError(),
    };
  });
  assert.deepEqual(errors, []);
  assert.equal(results.errors, 0);
  assert(results.botTicks > 0 && results.playing.frames > 0);
  assert.equal(results.playing.visible, 8, 'Expected all eight characters in combat');
  assert.equal(results.grouped.visible, 8, 'Expected all eight characters in the countdown');
  await page.close();
  return { quality, name, sample, ...info, ...results };
}

let browser;
try {
  await serve('base', process.env.BASE_DIST);
  await serve('previous', process.env.PREVIOUS_DIST);
  await serve('current', process.env.DIST || 'dist');
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: [
      '--disable-frame-rate-limit', '--disable-gpu-vsync', '--mute-audio',
      ...(process.platform === 'linux'
        ? ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface'] : []),
    ],
  });
  for (let i = 0; i < passes; i++) {
    for (const quality of Object.keys(qualities)) for (const name of sweepOnly ? [null] : Object.keys(locations)) {
      if (process.env.LEVEL && quality !== process.env.LEVEL) continue;
      if (!sweepOnly && process.env.AREA && name !== process.env.AREA) continue;
      for (let j = 0; j < servers.length; j++) {
        const { label, server } = servers[(i + j) % servers.length];
        const sample = await run(browser, server, quality, name, i);
        console.log(JSON.stringify({ build: label, chromium: browser.version(), ...sample }));
        // Keep the measurements even when the new map exceeds a limit. A
        // reference build may exceed it by design, so only gate this build.
        if (sweepOnly && label === 'current') {
          assert.equal(sample.views.length, 320);
          assert(sample.triangles < 1_500_000, quality + ' hit the triangle limit with shadows');
          assert(sample.calls <= 300, quality + ' exceeded 300 draw calls without shadows');
          assert(sample.bytes <= 60_000_000, quality + ' exceeded 60 MB through spawn');
        }
      }
    }
  }
} finally {
  await browser?.close();
  for (const { server } of servers) {
    server.httpServer.closeAllConnections();
    await server.close();
  }
}
