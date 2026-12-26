// Run with node scripts/check-menu.mjs after npm run build.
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
  const gate = page.locator('#gate');
  const playing = id => page.waitForFunction(id => document.querySelector(id).currentTime > 0.2, id);
  // Nothing starts until the first key. That key starts the intro and the music together.
  assert(await gate.isVisible());
  assert(await page.locator('main').evaluate(element => element.inert));
  await page.waitForTimeout(500);
  assert(await entrance.evaluate(video => video.paused) && await music.evaluate(audio => audio.paused));
  await press('Shift');
  assert(await gate.isVisible());
  await press('Enter');
  assert(await gate.isHidden());
  await playing('#entrance');
  await playing('#theme');
  assert(await scene.evaluate(video => video.paused));
  assert(await page.locator('main').evaluate(element => element.inert));
  await entrance.evaluate(video => { video.currentTime = video.duration - 0.3; });
  await entrance.waitFor({ state: 'hidden' });
  await playing('#scene');
  assert(!await page.locator('main').evaluate(element => element.inert));
  assert(await page.locator('#inicio').isVisible());
  assert(await music.evaluate(audio => !audio.paused));
  // The second key skips the intro.
  await page.reload();
  await press('a');
  await playing('#entrance');
  await press('Enter');
  await playing('#scene');
  await entrance.waitFor({ state: 'hidden' });
  assert(await page.locator('#inicio').isVisible());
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
  await press('Enter');
  await page.locator('#inicio').waitFor();
  assert(await scene.evaluate(video => video.paused));
  assert(await entrance.isHidden());
  await page.waitForFunction(() => !document.querySelector('#theme').paused);
  for (const [width, height] of [[320, 640], [390, 844], [844, 390], [1280, 720], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    for (const target of ['principal', 'opciones', 'principal', 'partida', 'principal', 'inicio']) {
      await page.locator(`[data-to="${target}"]:visible`).click();
      await page.locator('#' + target).waitFor();
      assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth), width + ' ' + target);
    }
  }
  assert.equal(await page.locator('#volume').inputValue(), '61');
  // A still mouse over another button does not change what the keyboard chose.
  await press('Enter');
  const { x, y } = await page.locator('#principal [data-to="opciones"]').boundingBox();
  await press('Escape');
  await page.mouse.move(x + 10, y + 10);
  await page.waitForTimeout(300);
  await page.locator('#inicio [data-to]').focus();
  await press('Enter');
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.to), 'partida');
  await press('Enter');
  await page.locator('#first').selectOption('garza');
  await page.locator('#second').selectOption('garza');
  assert.equal(await page.locator('#first').inputValue(), 'jaguar');
  assert.deepEqual([await page.locator('#size').inputValue(), await page.locator('#lives').inputValue()], ['4', '2']);
  assert.deepEqual(await page.locator('#size option').allTextContents(), ['1 vs 1', '2 vs 2', '4 vs 4', '8 vs 8']);
  assert.deepEqual(await page.locator('#lives option').allTextContents(), ['1', '2', '3', '4', '5']);
  assert.deepEqual(await page.locator('#mode option').allTextContents(), ['Team combat', 'Capture the flag', 'Hotspot']);
  for (const [mode, brief] of [['bandera', /rival flag/], ['punto', /zone/]]) {
    await page.locator('#mode').selectOption(mode);
    assert(await page.locator('#lives').isHidden(), 'Lives are offered in a mode without them');
    assert.match(await page.locator('#brief').textContent(), brief);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('open-combat.partida')).mode), mode);
    const size = page.viewportSize();
    await page.setViewportSize({ width: 1280, height: 720 });
    assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight), `New match does not fit at 1280 × 720 in ${mode}`);
    await page.setViewportSize(size);
  }
  await page.locator('#mode').selectOption('combate');
  assert(await page.locator('#lives').isVisible());
  await page.locator('#size').selectOption('8');
  await page.locator('#lives').selectOption('5');
  assert.deepEqual(await page.locator('#character option').allTextContents(), ['Luz', 'Capitán MMGA', 'Cuervo']);
  await page.locator('#character').selectOption('capitan');
  await page.locator('#team').selectOption('serpiente');
  assert.deepEqual(await page.locator('#character option').allTextContents(), ['El Patrón', 'El Compa', 'El Comandante']);
  assert.equal(await page.locator('#character').inputValue(), 'patron');
  await page.locator('#character').selectOption('comandante');
  await page.locator('#partida a').last().click();
  const root = server.resolvedUrls.local[0];
  await page.frameLocator('#game').locator('#start').waitFor();
  assert.equal(page.url(), root);
  await page.goBack();
  await page.locator('#principal').waitFor();
  assert.equal(await page.locator('#game').count(), 0);
  await page.goto(new URL('#principal', server.resolvedUrls.local[0]).href);
  await page.reload();
  await page.locator('[data-to="partida"]').click();
  assert.equal(await page.locator('#team').inputValue(), 'serpiente');
  assert.equal(await page.locator('#character').inputValue(), 'comandante');
  assert.deepEqual([await page.locator('#size').inputValue(), await page.locator('#lives').inputValue()], ['8', '5']);
  await press('Enter');
  await page.frameLocator('#game').getByText('8 VS 8 MATCH').waitFor();
  assert.equal(page.url(), root);
  // The match draws without stopping and would take time from the videos that follow.
  await page.goto('about:blank');

  // The address of the match also starts with the intro, and tapping works instead of keys.
  const phone = await browser.newContext({ reducedMotion: 'no-preference', hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  const direct = await phone.newPage();
  direct.on('pageerror', error => errors.push(error.message));
  await direct.goto(new URL('partida.html', server.resolvedUrls.local[0]).href);
  await direct.waitForURL(root);
  await direct.locator('#gate').tap();
  await direct.waitForFunction(() => document.querySelector('#entrance').currentTime > 0 && !document.querySelector('#theme').paused);
  await direct.touchscreen.tap(200, 400);
  await direct.waitForFunction(() => document.querySelector('#scene').currentTime > 0);
  await direct.locator('#entrance').waitFor({ state: 'hidden' });

  // If the video does not load, the menu appears anyway.
  const broken = await browser.newContext({ reducedMotion: 'no-preference' });
  await broken.route('**/entrada*.mp4', route => route.abort());
  const without = await broken.newPage();
  await without.goto(server.resolvedUrls.local[0]);
  await without.keyboard.press('Enter');
  await without.waitForFunction(() => !document.querySelector('main').inert, null, { timeout: 10000 });
  assert.deepEqual(errors, []);
  console.log('Menu, music, background and navigation correct.');
} finally {
  await browser?.close();
  await server.close();
}
