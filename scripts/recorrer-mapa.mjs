// A single continuous lap, starting at the south spawn. No camera jumps or warm-up lap.
import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

// Each destination is followed by ground-plan waypoints (x, z) in metres.
// The game handles height, stairs, camera collision and simulation timing.
const route = [
  ['Edificio gemelo', [116.25, 155.75], [118.25, 154.25]],
  ['Ayuntamiento',
    [104.75, 159.75], [90.75, 157.75], [87.75, 159.75], [73.75, 157.25], [71.75, 155.75],
    [69.25, 155.25],
  ],
  ['Hotel',
    [64.25, 151.75], [59.25, 150.75], [50.25, 151.75], [26.25, 151.25], [21.75, 155.25],
    [17.75, 154.75],
  ],
  ['Portales',
    [22.75, 154.75], [23.75, 142.25], [26.75, 139.25], [25.75, 133.75], [26.25, 132.25],
    [30.75, 130.25], [32.75, 117.25], [32.75, 64.25],
  ],
  ['Monte de Piedad', [29.75, 39.75], [18.25, 24.75], [18.25, 24.25]],
  ['Catedral',
    [34.75, 17.25], [68.25, 13.25], [80.75, 19.75], [83.25, 21.25], [86.25, 21.25],
    [89.75, 24.25], [91.75, 7.75], [93.75, 6.25], [99.25, 3.75], [105.75, 2.75],
    [109.75, 20.25],
  ],
  ['Sagrario', [111.75, 20.75], [115.25, 20.75], [121.25, 16.25]],
  ['West bridge', [146.25, 16.75], [148.25, 15.25], [155.25, 16.25]],
  ['Ruinas',
    [163.75, 16.75], [175.25, 16.25], [173.75, 16.25], [173.25, 17.25], [172.75, 19.75],
    [163.75, 19.75], [166.25, 24.25],
  ],
  ['Palacio Nacional',
    [166.25, 26.25], [168.75, 27.25], [171.25, 27.25], [177.75, 34.75], [183.75, 37.75],
    [185.75, 40.25], [181.75, 60.25], [179.75, 62.25], [179.35, 62.75], [180.25, 63.75],
    [192.75, 77.75], [191.75, 80.25], [180.25, 92.75], [167.25, 96.25],
  ],
  ['Ofrenda',
    [148.75, 102.75], [144.75, 109.75], [132.25, 120.25], [126.75, 122.75], [114.75, 122.75],
    [114.25, 121.25], [114.65, 120.75],
  ],
  ['Plaza',
    [113.75, 119.75], [103.25, 106.75], [100.25, 102.25], [99.75, 95.25], [99.25, 94.75],
    [94.25, 93.25], [92.25, 94.25], [84.25, 93.25],
  ],
  ['Tianguis', [72.75, 83.75], [69.25, 75.25], [64.25, 75.25]],
  ['Tent',
    [69.25, 75.25], [71.75, 81.75], [70.75, 93.25], [65.25, 98.75], [65.75, 112.75],
    [65.25, 114.25], [64.25, 119.25], [56.75, 119.75], [55.25, 121.25], [52.75, 127.25],
    [52.75, 127.75],
  ],
  ['Subway',
    [64.25, 127.75], [71.25, 124.75], [77.75, 114.75], [84.25, 108.75], [86.75, 100.25],
    [93.75, 93.75], [96.75, 84.75], [103.75, 78.25], [106.25, 69.75], [115.75, 60.25],
    [119.25, 59.75], [128.25, 59.75],
  ],
  ['Stage',
    [131.25, 64.75], [129.75, 73.75], [126.25, 73.25], [124.75, 71.75], [124.25, 71.75],
    [123.25, 70.75], [121.25, 68.25], [121.25, 77.25],
  ],
  ['Plaza',
    [119.75, 81.75], [115.25, 82.75], [111.25, 89.25], [106.25, 103.25], [103.75, 104.75],
    [96.25, 117.25], [96.25, 121.25],
  ],
  ['South Avenue', [95.75, 150.25], [94.75, 152.75], [95.25, 163.25]],
];

const server = await preview({
  configFile: false, logLevel: 'error',
  build: { outDir: path.resolve(process.env.DIST || 'dist') },
  preview: {
    host: '127.0.0.1', port: 0,
    headers: { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' },
  },
});
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: [
      '--disable-frame-rate-limit', '--disable-gpu-vsync', '--mute-audio',
      ...(process.platform === 'linux'
        ? ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface'] : []),
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  page.on('console', m => { if (m.text().startsWith('Leg ')) console.error(m.text()); });
  await page.addInitScript(() => {
    localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Alta' }));
    localStorage.setItem('open-combat.partida', JSON.stringify({ played: 1 }));
    sessionStorage.setItem('open-combat-entrada', '1');
  });
  await page.goto(new URL('partida.html?prueba', server.resolvedUrls.local[0]).href);
  await page.waitForFunction(() => document.body.dataset.ready, undefined, { timeout: 90000 });
  const hardware = await page.evaluate((route) => {
    const t = window.prueba, { renderer, controls } = t;
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    const draw = renderer.render.bind(renderer);
    const segments = [], details = new Map(), slow = [];
    const readBytes = () => ['navigation', 'resource'].flatMap(k => performance.getEntriesByType(k))
      .reduce((s, e) => s + e.decodedBodySize, 0);
    let last, x, z, spawn, start;
    let segment = 0, point = 1, still = 0, distance = 0;
    const frames = [];
    let peakTriangles = 0, these = [], legStart = 0;
    const threshold = 25;
    const stats = (list) => {
      const sorted = list.toSorted((a, b) => a - b);
      return {
        frames: list.length, seconds: list.reduce((a, b) => a + b, 0) / 1000,
        p95: sorted[Math.ceil(list.length * 0.95) - 1], max: sorted.at(-1),
        over: list.filter(ms => ms > threshold).length,
      };
    };
    renderer.render = (scene, ...args) => {
      const before = performance.now();
      draw(scene, ...args);
      const now = performance.now();
      const m = t.match;
      if (!m || window.walk) return;
      const b = m.player.body;
      if (!spawn) {
        // Keep the seven other figures in the scene without starting a firefight.
        m.brains.clear();
        spawn = [b.x, b.z];
        x = b.x;
        z = b.z;
        scene.traverse(o => {
          if (o.isGroup && o.name.endsWith('-lejos')) details.set(o.name.slice(0, -6), null);
        });
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowUp' }));
      }
      const dt = now - last;
      last = now;
      if (m.time < 0) {
        controls.yaw = Math.atan2(x - route[0][1][0], z - route[0][1][1]);
        return;
      }
      if (!start) start = { time: before, bytes: readBytes() };
      const delta = Math.hypot(b.x - x, b.z - z);
      distance += delta;
      still = delta < 0.001 ? still + dt : 0;
      x = b.x;
      z = b.z;
      const leg = route[segment];
      these.push(dt);
      frames.push(dt);
      peakTriangles = Math.max(peakTriangles, renderer.info.render.triangles);
      if (dt > threshold) slow.push({ leg: leg[0], dt, x, z, time: now - start.time, draw: now - before });
      for (const [name, obj] of details) {
        if (obj === true) continue;
        const model = obj ?? scene.getObjectByName(name);
        if (model) details.set(name, model.visible || model);
      }
      if (still > 1500) {
        window.walk = { stuck: [segment, point, leg[0], x, b.y, z, leg[point]], slow };
        return;
      }
      if (Math.hypot(x - leg[point][0], z - leg[point][1]) < 0.11 && ++point === leg.length) {
        const row = { name: leg[0], metres: distance - legStart, ...stats(these) };
        segments.push(row);
        console.log('Leg ' + JSON.stringify(row));
        these = [];
        legStart = distance;
        point = 1;
        if (++segment === route.length) {
          window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ArrowUp' }));
          window.walk = {
            spawn, distance, peakTriangles, ...stats(frames), segments, slow, bytes: start.bytes,
            split: details.has('puente'),
            seen: [...details].filter(([, v]) => v === true).map(([n]) => n), error: gl.getError(),
          };
          return;
        }
      }
      const [tx, tz] = route[segment][point];
      controls.yaw = Math.atan2(x - tx, z - tz);
      controls.pitch = -0.05;
    };
    return {
      gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
      width: gl.drawingBufferWidth, height: gl.drawingBufferHeight, ready: performance.now(), bytes: readBytes(),
    };
  }, route);
  assert(hardware.gpu && !/swiftshader|llvmpipe|software|lavapipe/i.test(hardware.gpu), 'Hardware rendering is required');
  assert.deepEqual([hardware.width, hardware.height], [1920, 1080]);
  await page.locator('#go').click();
  await page.waitForFunction(() => window.walk, undefined, { polling: 1000, timeout: 400000 });
  const result = await page.evaluate(() => window.walk);
  console.log(JSON.stringify({ chromium: browser.version(), hardware, ...result }));
  assert.deepEqual(errors, []);
  assert(!result.stuck, 'Stuck at ' + JSON.stringify(result.stuck));
  assert.equal(result.error, 0);
  assert.deepEqual(result.spawn, [95, 163]);
  assert(result.distance > 1000);
  assert.equal(result.segments.length, route.length);
  const landmarks = ['edificio-gemelo', 'ayuntamiento', 'hotel', 'portales', 'monte-de-piedad',
    'catedral', 'sagrario', 'ruinas', 'palacio-nacional'];
  // The #49 reference keeps the bridge inside ruinas.glb.
  if (result.split) landmarks.push('puente');
  assert.deepEqual(result.seen.sort(), landmarks.sort(), 'Missing detailed model on the first lap');
  assert(result.bytes <= 60_000_000);
  assert(result.peakTriangles <= 1_500_000);
  assert.equal(result.over, 0, 'The walk exceeded 25 ms');
} finally {
  await browser?.close();
  server.httpServer.closeAllConnections();
  await server.close();
}
