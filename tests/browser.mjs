// Compare production builds on the same browser. Only player-visible contracts fail the test.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { preview } from 'vite';

mkdirSync('test-results', { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

async function inspect(label, dir) {
  const server = await preview({ configFile: false, build: { outDir: resolve(dir) },
    preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  const advance = frames => page.evaluate(n => {
    for (let i = 0; i < n; i++) window.prueba.frame(1 / 60);
    window.prueba.draw();
  }, frames);
  const shots = {};
  async function capture(name) {
    const path = 'test-results/' + label + '-' + name + '.png';
    await page.screenshot({ path, animations: 'disabled' });
    shots[name] = await sharp(path).resize(48, 27).removeAlpha().raw().toBuffer();
  }
  try {
    await page.addInitScript(() => localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' })));
    await page.goto(new URL('partida.html?prueba', server.resolvedUrls.local[0]).href);
    await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
    await page.evaluate(() => window.prueba.manual());
    await page.getByRole('button', { name: 'Start' }).click();
    await advance(200);
    await page.locator('#hud').waitFor();
    await page.waitForLoadState('networkidle');
    await advance(1);
    await capture('spawn');
    const ammo = () => page.locator('#ammo').innerText();
    const full = await ammo();
    assert(Number(full) > 0);
    await page.mouse.down();
    await advance(10);
    await page.mouse.up();
    assert(Number(await ammo()) < Number(full), 'Firing should spend ammo on the HUD');
    await advance(30);
    await page.keyboard.press('r');
    await advance(210);
    assert.equal(await ammo(), full, 'Reloading should refill the magazine');
    await page.keyboard.down('Tab');
    await advance(1);
    await page.locator('#score').waitFor();
    await capture('score');
    await page.keyboard.up('Tab');
    await advance(1);
    await page.locator('#score').waitFor({ state: 'hidden' });
    const times = await page.evaluate(async () => {
      const { frame, draw } = window.prueba;
      const times = [];
      for (let i = 0; i < 35; i++) {
        const start = performance.now();
        frame(1 / 60);
        draw();
        await new Promise(requestAnimationFrame);
        if (i >= 5) times.push(performance.now() - start);
      }
      return times.sort((a, b) => a - b);
    });
    assert.deepEqual(errors, []);
    const metrics = { medianMs: times[15], p95Ms: times[28] };
    console.log(label, metrics);
    return { shots, metrics };
  } catch (error) {
    await capture('failure').catch(() => {});
    throw error;
  } finally {
    await page.close();
    await server.close();
  }
}

try {
  let base;
  if (process.env.BASE_DIST) {
    try {
      base = await inspect('base', process.env.BASE_DIST);
    } catch (error) {
      console.warn('::warning::Comparison unavailable for the base build', error);
    }
  }
  const current = await inspect('current', 'dist');
  const report = { current: current.metrics, base: base?.metrics };
  if (base) {
    for (const [name, pixels] of Object.entries(current.shots)) {
      const delta = pixels.reduce((sum, value, i) => sum + Math.abs(value - base.shots[name][i]), 0);
      report[name + 'MeanDelta'] = delta / pixels.length;
      if (report[name + 'MeanDelta'] > 12) console.warn('::warning::Review ' + name + ' screenshots');
    }
    if (current.metrics.p95Ms > base.metrics.p95Ms * 1.3) console.warn('::warning::Review frame times (+30% p95)');
  }
  console.log(report);
  writeFileSync('test-results/comparison.json', JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
