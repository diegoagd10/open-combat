import assert from 'node:assert/strict';
import test from 'node:test';
import { visit } from './page.mjs';

test('Pausing while firing, reloading, throwing or down stops the match', () => visit(async (page, root) => {
  await page.setViewportSize({ width: 480, height: 270 });
  await page.addInitScript(() => localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' })));
  await page.goto(new URL('partida.html?prueba', root).href);
  await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
  await page.evaluate(() => window.prueba.manual());
  await page.getByRole('button', { name: 'Start' }).click();
  const advance = (seconds) => page.evaluate((count) => {
    for (let i = 0; i < count; i++) window.prueba.frame(1 / 60);
  }, Math.round(seconds * 60));
  const look = () => page.evaluate(() => {
    const { time, fighters, projectiles } = window.prueba.match;
    return { time, projectiles: projectiles.map(({ age, position }) => [age, ...position]),
      fighters: fighters.map(({ health, lives, dead, ammo, reload, grenades, body }) => [health, lives, dead, ...ammo, reload, grenades, body.x, body.y, body.z]) };
  });
  const paused = async (moment) => {
    await page.evaluate(() => window.prueba.controls.onPause());
    await page.getByRole('button', { name: 'Resume' }).waitFor();
    const before = await look();
    await page.keyboard.press('r');
    await page.keyboard.press('g');
    await advance(5);
    assert.deepEqual(await look(), before, `The match goes on during a pause while ${moment}`);
    await page.getByRole('button', { name: 'Resume' }).click();
    await advance(0.1);
    assert((await look()).time > before.time, `The match does not go on after a pause while ${moment}`);
  };
  await advance(3.2);
  await page.mouse.down();
  await advance(0.3);
  await paused('firing');
  await page.mouse.up();
  await page.keyboard.press('r');
  await advance(0.3);
  assert((await look()).fighters[0][5] !== null, 'It does not reload');
  await paused('reloading');
  await page.keyboard.press('g');
  await advance(1);
  assert((await look()).projectiles.length > 0, 'It does not throw');
  await paused('a Piñata is in the air');
  await page.evaluate(() => window.prueba.match.player.hurt(100, 0));
  await paused('waiting to respawn');
}));
