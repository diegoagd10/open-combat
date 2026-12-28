// Rule 7 of docs/architecture.md: what a player decides enters the match in four ways, and nothing else does.
// Records a player in the real page, plays the recording again without the page, and both matches have to be the same.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './page.mjs';

const SECONDS = 25;
const SEED = 31827;

// Runs in the page.
function record(seconds) {
  const { match, frame } = window.prueba;
  const { player } = match;
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const chance = () => {
    let state = 4242;
    return () => (state = (state * 48271) % 2147483647) / 2147483647;
  };
  const state = ({ fighters, phase, time, projectiles, objective }) => JSON.stringify([
    phase, time, projectiles.map(({ id, position }) => [id, position]), objective && ['red', 'serpiente'].map((team) => { const { who, ...rest } = objective.standing(team); return [rest, who?.name]; }),
    fighters.map(({ body, look, health, lives, ammo, grenades, held, downs }) => [body, look, health, lives, ammo, grenades, held, downs]),
  ]);
  match.random = chance();

  // What enters: the keys, the look and the aim before each step, and dropping the Piñata when the mouse is lost.
  const entered = [];
  const seen = [];
  const done = { shots: 0, throws: 0, lowered: 0 };
  let lowered = false;
  const lower = player.lower.bind(player);
  player.lower = () => {
    lowered = true;
    if (player.hands.state.waiting) done.lowered++;
    lower();
  };
  const step = match.step.bind(match);
  match.step = () => {
    entered.push(copy({ lowered, intent: player.intent, look: player.look, aimFrom: match.aimFrom }));
    lowered = false;
    step();
    for (const event of match.events) {
      if (event.type === 'shot' && event.shooter === player) done.shots++;
      if (event.type === 'throw' && event.projectile.owner === player) done.throws++;
    }
    if (entered.length % 60 === 0) seen.push(state(match));
  };

  // The player, with the events of a real keyboard and mouse.
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }));
  const button = (type, number) => window.dispatchEvent(new MouseEvent(type, { button: number }));
  const SCRIPT = {
    // Another window takes the keyboard while the Piñata is in the hand. It goes first, right after the countdown, before anyone can shoot the player.
    190: () => key('keydown', 'KeyG'), 240: () => window.dispatchEvent(new Event('blur')),
    250: () => key('keydown', 'KeyW'), 260: () => key('keydown', 'ShiftLeft'), 380: () => key('keyup', 'ShiftLeft'),
    400: () => key('keydown', 'KeyD'), 420: () => key('keydown', 'Space'), 440: () => key('keyup', 'KeyD'),
    480: () => button('mousedown', 2), 500: () => button('mousedown', 0), 620: () => button('mouseup', 0), 630: () => button('mouseup', 2),
    640: () => key('keydown', 'KeyG'), 700: () => key('keyup', 'KeyG'), 860: () => key('keydown', 'KeyR'),
    1200: () => key('keydown', 'Digit2'), 1380: () => button('mousedown', 0), 1390: () => button('mouseup', 0),
    1410: () => key('keydown', 'KeyC'), 1440: () => key('keydown', 'KeyS'),
  };
  for (let i = 0; i < seconds * 60; i++) {
    SCRIPT[i]?.();
    window.dispatchEvent(new MouseEvent('mousemove', { movementX: Math.round(12 * Math.sin(i / 40)), movementY: Math.round(3 * Math.sin(i / 25)) }));
    frame(1 / 60);
  }
  delete match.step;
  delete player.lower;

  // The same match from the beginning. The rivals are drawn by lot when it is made.
  const made = (one) => one.fighters.map(({ character }) => character).join();
  let again;
  for (let seed = 1; !again || made(again) !== made(match); seed++) {
    let value = seed * 7919993;
    again = new match.constructor(match.solids, match.routes, { ...match.setup, random: () => (value = (value * 48271) % 2147483647) / 2147483647 });
    if (seed > 200) return { error: 'The same characters did not come out' };
  }
  again.random = chance();
  const differs = [];
  entered.forEach(({ lowered: dropped, intent, look, aimFrom }, i) => {
    if (dropped) again.player.lower();
    again.player.intent = intent;
    Object.assign(again.player.look, look);
    again.aimFrom = aimFrom;
    again.step();
    again.events = [];
    if ((i + 1) % 60 === 0 && state(again) !== seen[(i + 1) / 60 - 1]) differs.push((i + 1) / 60);
  });
  return { done, steps: entered.length, differs };
}

test('A recorded player gives the same match', async (t) => {
  await visit(async (page, root) => {
    await page.setViewportSize({ width: 320, height: 180 });
    for (const mode of ['combate', 'bandera', 'punto']) {
      await t.test(mode, async () => {
        await page.addInitScript((mode) => {
          localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
          localStorage.setItem('open-combat.partida', JSON.stringify({ size: 4, mode }));
        }, mode);
        await page.goto(new URL('partida.html?prueba', root).href);
        await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
        await page.evaluate((seed) => {
          window.prueba.manual();
          // The page takes the seed of the match from here: always the same match.
          let value = seed;
          Math.random = () => (value = (value * 48271) % 2147483647) / 2147483647;
        }, SEED);
        await page.getByRole('button', { name: 'Start' }).click();
        // Until the browser gives the mouse to the page, the player does not turn.
        await page.waitForFunction(() => document.pointerLockElement, undefined, { polling: 50 });
        const { error, done, steps, differs } = await page.evaluate(record, SECONDS);
        assert.equal(error, undefined);
        assert(steps > SECONDS * 55, `Only ${steps} steps`);
        assert(done.shots > 3 && done.throws > 0 && done.lowered > 0, `The player did too little: ${JSON.stringify(done)}`);
        assert.deepEqual(differs, [], 'Seconds in which the recording is another match: something enters without being recorded');
      });
    }
  });
});
