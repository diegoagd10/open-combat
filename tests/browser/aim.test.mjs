// A click shoots where the mouse pointed at that moment, at any frame rate.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './page.mjs';

// Runs in the page. The mouse sweeps to the left, clicks in the middle of a frame and goes on sweeping.
function sweep(rate) {
  const { match, controls, frame } = window.prueba;
  const { player } = match;
  match.brains.clear();
  while (match.phase !== 'playing') frame(1 / 60);
  const turn = (movementX) => window.dispatchEvent(new MouseEvent('mousemove', { movementX }));
  for (let i = 0; i < 10; i++) {
    turn(-40);
    frame(1 / rate);
  }
  turn(-40);
  const { yaw } = controls;
  window.dispatchEvent(new MouseEvent('mousedown', { button: 0 }));
  window.dispatchEvent(new MouseEvent('mouseup', { button: 0 }));
  turn(-40);
  const step = match.step.bind(match);
  let aimed = null;
  match.step = () => {
    step();
    if (!aimed && match.events.some(({ type, shooter }) => type === 'shot' && shooter === player)) aimed = match.aimFrom.direction;
  };
  for (let i = 0; i < 10 && !aimed; i++) frame(1 / rate);
  delete match.step;
  if (!aimed) return null;
  const off = Math.atan2(-aimed[0], -aimed[2]) - yaw;
  return Math.atan2(Math.sin(off), Math.cos(off));
}

test('A click shoots where the mouse pointed', async (t) => {
  await visit(async (page, root) => {
    for (const rate of [30, 60, 144]) {
      await page.goto(new URL('partida.html?prueba', root).href);
      await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
      await page.evaluate(() => {
        window.prueba.manual();
        document.getElementById('go').click();
      });
      await page.waitForFunction(() => document.pointerLockElement);
      const off = await page.evaluate(`(${sweep})(${rate})`);
      await t.test(`${rate} frames per second`, () => {
        assert.notEqual(off, null, 'No shot');
        assert(Math.abs(off) < 0.001, `${(off * 180) / Math.PI} degrees away`);
      });
    }
  });
});
