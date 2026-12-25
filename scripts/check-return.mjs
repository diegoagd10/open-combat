// Ejecutar con node scripts/check-return.mjs después de npm run build.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ reducedMotion: 'no-preference', viewport: { width: 480, height: 300 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url());
  });
  const press = key => page.keyboard.press(key);
  await page.goto(new URL('mapa.html', server.resolvedUrls.local[0]).href);
  const start = page.locator('#start');
  await start.click();
  await page.waitForTimeout(500);
  const still = await page.screenshot();
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(800);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(500);
  assert(!still.equals(await page.screenshot()), 'El personaje no avanza');
  await press('Escape');
  await page.getByRole('button', { name: 'Continuar' }).waitFor();
  await press('Enter');
  await start.waitFor({ state: 'hidden' });
  await press('Escape');
  await start.waitFor();
  await press('Tab');
  await press('Enter');
  await page.locator('#principal').waitFor();
  assert(await page.locator('#principal button').first().evaluate(button => button === document.activeElement));
  await page.goto(new URL('mapa.html', server.resolvedUrls.local[0]).href);
  // También se puede salir antes de entrar al mapa.
  await page.getByRole('link', { name: 'Volver al menú principal' }).click();
  await page.locator('#principal').waitFor();
  // Si el navegador deniega la captura, Esc sigue abriendo la pausa.
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('Sin captura'));
  });
  await page.goto(new URL('mapa.html', server.resolvedUrls.local[0]).href);
  await start.click();
  await page.locator('body.drag-to-look').waitFor();
  await press('Escape');
  await page.getByRole('link', { name: 'Volver al menú principal' }).click();
  await page.locator('#principal').waitFor();
  assert.deepEqual(errors, []);
  console.log('Pausa, reanudación y regreso al menú correctos.');
} finally {
  await browser?.close();
  await server.close();
}
