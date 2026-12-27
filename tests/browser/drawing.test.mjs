// The drawing and the sound show what happened in the match and never change it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './page.mjs';

// Runs in the page. Plays a match with bots and lists what changes in the rules after their last step of each frame.
function play({ seconds }) {
  // Comparing is slow, so one frame of each six.
  const EVERY = 6;
  const { match, controls, frame } = window.prueba;
  // What the rules remember: every field, at any depth. The map does not change.
  const fixed = new Set([match.solids, match.routes, match.setup]);
  // The screen only does two things: it takes the news of the match, and says where the player aims from.
  const allowed = ['events', 'aimFrom'];
  const read = (root) => {
    const seen = new Map();
    const visited = new Set(fixed);
    const walk = (value, path) => {
      if (typeof value === 'function') return;
      if (value === null || typeof value !== 'object') {
        seen.set(path, value);
        return;
      }
      if (visited.has(value)) return;
      visited.add(value);
      if (value instanceof Map) {
        seen.set(`${path}.size`, value.size);
        [...value].forEach(([key, one], i) => (walk(key, `${path}.key ${i}`), walk(one, `${path}.${i}`)));
      } else if (value instanceof Set) {
        seen.set(`${path}.size`, value.size);
        [...value].forEach((one, i) => walk(one, `${path}.${i}`));
      } else if (ArrayBuffer.isView(value)) {
        // The routes keep long tables that only the bots use.
        let sum = 0;
        for (let i = 0; i < value.length; i++) sum = (sum * 31 + value[i]) % 1e9;
        seen.set(path, sum);
      } else for (const key of Object.keys(value)) if (value !== match || !allowed.includes(key)) walk(value[key], `${path}.${key}`);
    };
    walk(root, 'match');
    return seen;
  };
  // The body remembers its places the first time that someone asks.
  const ask = () => match.fighters.forEach((fighter) => [fighter.head, fighter.neck]);
  let after = null;
  const step = match.step.bind(match);
  match.step = () => {
    step();
    ask();
    after = frames % EVERY === 0 ? read(match) : null;
  };
  const changed = {};
  let frames = 0;
  let compared = 0;
  for (; frames < seconds * 60 && match.phase !== 'over'; frames++) {
    controls.yaw += 0.01;
    frame(1 / 60);
    if (!after) continue;
    compared++;
    const now = read(match);
    for (const key of new Set([...after.keys(), ...now.keys()])) {
      if (!Object.is(after.get(key), now.get(key))) changed[key] ??= `${after.get(key)} -> ${now.get(key)}`;
    }
  }
  match.step = step;
  return { changed, compared };
}

test('Drawing and sound do not change the match', async () => {
  await visit(async (page, root) => {
    await page.setViewportSize({ width: 320, height: 180 });
    await page.addInitScript(() => {
      localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
      localStorage.setItem('open-combat.partida', JSON.stringify({ size: 4, mode: 'bandera' }));
      let state = 7919;
      Math.random = () => (state = (state * 48271) % 2147483647) / 2147483647;
    });
    await page.goto(new URL('partida.html?prueba', root).href);
    await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
    await page.evaluate(() => window.prueba.manual());
    await page.getByRole('button', { name: 'Start' }).click();
    const { changed, compared } = await page.evaluate(play, { seconds: 60 });
    assert(compared > 500, `Only ${compared} frames`);
    assert.deepEqual(changed, {});
  });
});
