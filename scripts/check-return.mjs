// Run with node scripts/check-return.mjs after npm run build.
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
  assert(!still.equals(await page.screenshot()), 'The character does not move forward');
  await press('Escape');
  await page.getByRole('button', { name: 'Resume' }).waitFor();
  await press('Enter');
  await start.waitFor({ state: 'hidden' });
  await press('Escape');
  await start.waitFor();
  await press('Tab');
  await press('Enter');
  await page.locator('#principal').waitFor();
  assert(await page.locator('#principal button').first().evaluate(button => button === document.activeElement));
  await page.goto(new URL('mapa.html', server.resolvedUrls.local[0]).href);
  // It is also possible to leave before entering the map.
  await page.getByRole('link', { name: 'Back to main menu' }).click();
  await page.locator('#principal').waitFor();
  // If the browser denies the capture, Esc still opens the pause.
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('No capture'));
  });
  await page.goto(new URL('mapa.html', server.resolvedUrls.local[0]).href);
  await start.click();
  await start.waitFor({ state: 'hidden' });
  await press('Escape');
  await page.getByRole('link', { name: 'Back to main menu' }).click();
  await page.locator('#principal').waitFor();

  // The whole game stays at the root. The match loads only when someone plays, and leaving it frees everything.
  const root = server.resolvedUrls.local[0];
  const player = await browser.newPage({ viewport: { width: 480, height: 300 } });
  player.on('pageerror', error => errors.push(error.message));
  const models = [];
  player.on('request', request => { if (/\.(glb|bin)$/.test(request.url())) models.push(request.url()); });
  await player.addInitScript(() => {
    localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
    if (window === parent) return;
    // The menu keeps what the match creates, to see it closed.
    const { AudioContext } = window;
    window.AudioContext = class extends AudioContext {
      constructor(...options) {
        super(...options);
        parent.sound = this;
      }
    };
    const { getContext } = HTMLCanvasElement.prototype;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      const context = getContext.call(this, type, ...rest);
      if (type === 'webgl2') parent.graphics = context;
      return context;
    };
  });
  // With another page before the game, one step back too many leaves the site.
  await player.goto(new URL('mapa.html', root).href);
  await player.goto(root + '#principal');
  models.length = 0;
  await player.waitForTimeout(1000);
  assert.deepEqual(models, [], 'The menu loads the models of the match');
  const game = player.frameLocator('#game');
  for (const leave of ['link', 'browser', 'double click']) {
    await player.locator('#principal [data-to="partida"]').click();
    await player.locator('[data-first]:visible').click();
    await game.locator('body[data-ready]').waitFor({ timeout: 90000 });
    assert(models.length > 0);
    assert(await player.evaluate(() => document.querySelector('#theme').paused && document.querySelector('#scene').paused));
    await game.locator('#go').click();
    await game.locator('#hud').waitFor();
    await player.waitForFunction(() => window.sound.state === 'running' && document.fullscreenElement);
    assert.equal(player.url(), root);
    await player.keyboard.press('Escape');
    await game.getByRole('button', { name: 'Resume' }).waitFor();
    assert(await player.evaluate(() => document.fullscreenElement), 'Pausing leaves the full screen');
    if (leave === 'link') await game.getByRole('link', { name: 'Back to menu' }).click();
    else if (leave === 'browser') await player.goBack();
    else {
      await game.getByRole('link', { name: 'Back to menu' }).evaluate(link => { link.click(); link.click(); });
      await player.waitForTimeout(500);
    }
    await player.locator('#principal').waitFor();
    assert.equal(await player.locator('#game').count(), 0);
    assert.equal(player.url(), root);
    await player.waitForFunction(() => !document.fullscreenElement);
    await player.waitForFunction(() => window.graphics.isContextLost() && !document.querySelector('#theme').paused);
    assert.notEqual(await player.evaluate(() => window.sound.state), 'running');
    assert.equal(await player.evaluate(() => document.activeElement.dataset.to), 'partida');
  }

  // Esc also pauses while the browser is still capturing the mouse, and never leaves it captured.
  for (const moment of ['asked', 'granted']) {
    const early = await browser.newPage({ viewport: { width: 480, height: 300 } });
    early.on('pageerror', error => errors.push(error.message));
    await early.addInitScript(moment => {
      const { requestPointerLock } = HTMLCanvasElement.prototype;
      const escape = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
      HTMLCanvasElement.prototype.requestPointerLock = function () {
        HTMLCanvasElement.prototype.requestPointerLock = requestPointerLock;
        const answer = this.requestPointerLock();
        if (moment === 'asked') queueMicrotask(escape);
        window.answered = answer.then(() => { if (moment === 'granted') escape(); });
        return answer;
      };
    }, moment);
    await early.goto(new URL('mapa.html', root).href);
    await early.locator('#start').click();
    await early.getByRole('button', { name: 'Resume' }).waitFor();
    await early.evaluate(() => window.answered);
    await early.waitForFunction(() => !document.pointerLockElement);
    await early.waitForTimeout(500);
    await early.locator('#start').click();
    await early.waitForFunction(() => document.pointerLockElement);
    assert(await early.locator('#start').isHidden());
    await early.close();
  }
  assert.deepEqual(errors, []);
  console.log('Pause, resume and return to the menu correct.');
} finally {
  await browser?.close();
  await server.close();
}
