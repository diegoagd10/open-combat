// Ejecutar con node scripts/check-menu.mjs después de npm run build.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
  const page = await browser.newPage({ reducedMotion: 'no-preference' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.goto(server.resolvedUrls.local[0]);
  const music = page.locator('#theme');
  const scene = page.locator('#scene');
  const entrance = page.locator('#entrance');
  const press = key => page.keyboard.press(key);
  await page.waitForFunction(() => document.querySelector('#entrance').currentTime > 0);
  assert(await scene.evaluate(video => video.paused));
  await page.locator('#motion').click();
  assert(await entrance.evaluate(video => video.paused));
  await page.locator('#motion').click();
  await entrance.evaluate(video => { video.currentTime = video.duration - 0.3; });
  await entrance.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.querySelector('#scene').currentTime > 0);
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#scene').currentTime > 0);
  assert(await entrance.isHidden());
  assert(await music.evaluate(audio => audio.paused));
  await press('Enter');
  await page.waitForFunction(() => document.querySelector('#theme').currentTime > 0.5);
  const position = await music.evaluate(audio => audio.currentTime);
  await press('ArrowDown');
  await press('Enter');
  await page.locator('#volume').waitFor();
  await press('ArrowRight');
  await press('Escape');
  await press('Escape');
  assert(await music.evaluate((audio, position) => audio.currentTime >= position && !audio.paused, position));
  assert.equal(await music.evaluate(audio => audio.volume), 0.61);

  for (const media of [music, scene]) {
    await media.evaluate(element => { element.currentTime = element.duration - 0.3; });
    await page.waitForFunction(element => !element.paused && element.currentTime < 2,
      await media.elementHandle(), { timeout: 5000 });
  }
  await page.locator('#motion').click();
  assert(await scene.evaluate(video => video.paused));
  assert(await music.evaluate(audio => !audio.paused));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  assert(await scene.evaluate(video => video.paused));
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  assert(await entrance.isHidden());
  for (const [width, height] of [[320, 640], [390, 844], [844, 390], [1280, 720], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    for (const target of ['principal', 'opciones', 'principal', 'partida', 'principal', 'inicio']) {
      await page.locator(`[data-to="${target}"]:visible`).click();
      await page.locator('#' + target).waitFor();
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), width + ' ' + target);
    }
  }
  assert.equal(await page.locator('#volume').inputValue(), '61');
  await press('Enter');
  await press('Enter');
  await page.locator('#first').selectOption('garza');
  await page.locator('#second').selectOption('garza');
  assert.equal(await page.locator('#first').inputValue(), 'jaguar');
  await page.locator('#team').selectOption('serpiente');
  await page.locator('#partida a').last().click();
  await page.waitForURL('**/mapa.html');
  await page.goBack();
  await page.goto(new URL('#principal', server.resolvedUrls.local[0]).href);
  await page.reload();
  await page.locator('[data-to="partida"]').click();
  assert.equal(await page.locator('#team').inputValue(), 'serpiente');
  await press('Enter');
  await page.waitForURL('**/partida.html');
  // La partida dibuja sin parar y le quitaría tiempo a los videos que siguen.
  await page.goto('about:blank');

  const openWithoutPreload = async () => {
    const context = await browser.newContext({ reducedMotion: 'no-preference' });
    await context.addInitScript(() => {
      Object.defineProperty(HTMLMediaElement.prototype, 'preload', {
        set() { this.setAttribute('preload', 'metadata'); },
      });
      addEventListener('canplaythrough', event => event.stopImmediatePropagation(), true);
    });
    const limited = await context.newPage();
    limited.on('pageerror', error => errors.push(error.message));
    await limited.goto(server.resolvedUrls.local[0]);
    return limited;
  };
  const entranceStarted = () => document.querySelector('#entrance').currentTime > 0;
  const withButton = await openWithoutPreload();
  await withButton.locator('#motion').click();
  await withButton.locator('#motion').click();
  await withButton.waitForFunction(entranceStarted, null, { timeout: 3000 });
  const unattended = await openWithoutPreload();
  await unattended.waitForTimeout(4000);
  assert(!await unattended.evaluate(entranceStarted));
  await unattended.waitForFunction(entranceStarted, null, { timeout: 8000 });
  await unattended.waitForFunction(() => document.querySelector('#scene').currentTime > 0, null, { timeout: 15000 });
  assert(await unattended.locator('#entrance').isHidden());
  assert.deepEqual(errors, []);
  console.log('Menú, música, fondo y navegación correctos.');
} finally {
  await browser?.close();
  await server.close();
}
