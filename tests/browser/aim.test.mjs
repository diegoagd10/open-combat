// A click shoots where the mouse pointed at that moment, at any frame rate.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './page.mjs';

// Runs in the page. First a click with the mouse still. Then the mouse sweeps to the left and up, clicks in the middle of a
// frame and goes on sweeping.
function clicks(rate) {
  const { match, controls, frame } = window.prueba;
  const { player } = match;
  match.brains.clear();
  while (match.phase !== 'playing') frame(1 / 60);
  for (let i = 0; i < rate; i++) frame(1 / rate);
  const turn = (movementX, movementY) => window.dispatchEvent(new MouseEvent('mousemove', { movementX, movementY }));
  const press = () => {
    for (const type of ['mousedown', 'mouseup']) window.dispatchEvent(new MouseEvent(type, { button: 0 }));
  };
  // Where the next shot is aimed from.
  const shoot = () => {
    const step = match.step.bind(match);
    let aimed = null;
    match.step = () => {
      step();
      if (!aimed && match.events.some(({ type, shooter }) => type === 'shot' && shooter === player)) aimed = match.aimFrom;
    };
    for (let i = 0; i < 10 && !aimed; i++) frame(1 / rate);
    delete match.step;
    return aimed;
  };
  const far = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));

  const { origin, direction } = match.aimFrom;
  press();
  const still = shoot();
  // The recoil of the first shot settles.
  for (let i = 0; i < 2 * rate; i++) frame(1 / rate);

  for (let i = 0; i < 10; i++) {
    turn(-40, -8);
    frame(1 / rate);
  }
  turn(-40, -8);
  const { yaw, pitch } = controls;
  press();
  turn(-40, -8);
  const swept = shoot();
  const pointed = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  return {
    still: still && { origin: far(still.origin, origin), direction: far(still.direction, direction) },
    swept: swept && far(swept.direction, pointed),
  };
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
      const { still, swept } = await page.evaluate(`(${clicks})(${rate})`);
      await t.test(`${rate} frames per second, with the mouse still`, () => {
        assert(still, 'No shot');
        assert(still.origin < 0.001, `The shot is aimed from ${still.origin} m away from the camera`);
        assert(still.direction < 0.001, `${(still.direction * 180) / Math.PI} degrees away`);
      });
      await t.test(`${rate} frames per second, turning`, () => {
        assert(swept !== null, 'No shot');
        assert(swept < 0.001, `${(swept * 180) / Math.PI} degrees away`);
      });
    }
  });
});
