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
  const gate = page.locator('#gate');
  const playing = id => page.waitForFunction(id => document.querySelector(id).currentTime > 0.2, id);
  // Nada empieza hasta la primera tecla. Esa tecla arranca juntas la entrada y la música.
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
  // La segunda tecla salta la entrada.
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
  // Un ratón quieto sobre otro botón no cambia lo que eligió el teclado.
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
  await page.locator('#team').selectOption('serpiente');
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
  await press('Enter');
  await page.frameLocator('#game').locator('#panel').waitFor();
  assert.equal(page.url(), root);
  // La partida dibuja sin parar y le quitaría tiempo a los videos que siguen.
  await page.goto('about:blank');

  // La dirección de la partida también empieza por la entrada, y se puede tocar en lugar de usar teclas.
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

  // Si el video no carga, el menú aparece de todas formas.
  const broken = await browser.newContext({ reducedMotion: 'no-preference' });
  await broken.route('**/entrada*.mp4', route => route.abort());
  const without = await broken.newPage();
  await without.goto(server.resolvedUrls.local[0]);
  await without.keyboard.press('Enter');
  await without.waitForFunction(() => !document.querySelector('main').inert, null, { timeout: 10000 });
  assert.deepEqual(errors, []);
  console.log('Menú, música, fondo y navegación correctos.');
} finally {
  await browser?.close();
  await server.close();
}
