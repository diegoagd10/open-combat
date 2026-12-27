// Jumps out of a window of the Hotel with the keyboard. tests/windows.test.mjs tries all of them without a browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import { visit } from './page.mjs';

test('W and Space take the player out of a window', () => visit(async (page, root) => {
  await page.setViewportSize({ width: 480, height: 270 });
  await page.addInitScript(() => localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' })));
  await page.goto(new URL('partida.html?prueba', root).href);
  await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
  await page.evaluate(() => window.prueba.manual());
  await page.getByRole('button', { name: 'Start' }).click();
  await page.evaluate(() => {
    const { prueba } = window;
    prueba.frame(1 / 60);
    prueba.match.brains.clear();
    prueba.match.phase = 'playing';
    prueba.match.time = 0;
    // On the upper floor of the Hotel, in front of an east window. The street starts at x = 36.
    prueba.match.player.place(33.4, 4.15, 151.33, -Math.PI / 2);
    prueba.controls.yaw = -Math.PI / 2;
  });
  await page.keyboard.down('w');
  await page.keyboard.down('Space');
  const { reached, health } = await page.evaluate(() => {
    const { prueba } = window;
    const { player } = prueba.match;
    let reached = 0;
    let health = player.health;
    for (let i = 0; i < 150; i++) {
      prueba.frame(1 / 60);
      reached = Math.max(reached, player.body.x);
      health = Math.min(health, player.health);
    }
    return { reached, health };
  });
  assert(reached > 36.4, `The player stops at x = ${reached.toFixed(2)}`);
  assert.equal(health, 100);
}));
