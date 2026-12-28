// Rule 8 of docs/architecture.md: the same keys, look and aim give the same match at any frame rate.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './page.mjs';

const RATES = [60, 30, 144];
const SECONDS = 30;

// Runs in the page. The player decides the same in each step of the match, and the frames come at `rate` per second.
function play({ rate, seconds }) {
  const { match, controls, frame } = window.prueba;
  const { player } = match;
  const facing = player.look.yaw;
  const seen = [];
  let steps = 0;
  let shots = 0;
  const step = match.step.bind(match);
  match.step = () => {
    const turn = steps % 300;
    player.look.yaw = facing + 0.7 * Math.sin(steps / 45);
    player.look.pitch = 0.05 * Math.sin(steps / 30);
    player.intent = { ...player.intent, forward: turn < 200 ? 1 : 0, sprint: turn < 100, aim: turn > 200, fire: turn > 220, reload: turn === 199, dodge: turn === 150 ? 1 : 0, grenade: steps > 1000 && steps < 1060 };
    const { yaw, pitch } = player.look;
    match.aimFrom = { origin: player.eye, direction: [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)] };
    step();
    steps++;
    shots += match.events.filter(({ type, shooter }) => type === 'shot' && shooter === player).length;
    if (steps % 60 === 0) seen.push(JSON.stringify(match.fighters.map(({ body, look, health, lives, ammo, grenades }) => [body, look, health, lives, ammo, grenades])));
  };
  while (steps < seconds * 60) {
    controls.yaw = player.look.yaw;
    frame(1 / rate);
    // The drawing may take chance in any frame, and that must not reach the match.
    Math.random();
  }
  delete match.step;
  return { shots, seen: seen.slice(0, seconds) };
}

test('The frame rate does not change the match', async (t) => {
  await visit(async (page, root) => {
    await page.setViewportSize({ width: 320, height: 180 });
    await page.addInitScript(() => {
      localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
      localStorage.setItem('open-combat.partida', JSON.stringify({ size: 4, mode: 'punto' }));
      // The page always starts with the same chance. What it draws also takes from here.
      window.lot = () => {
        let state = 7919;
        Math.random = () => (state = (state * 48271) % 2147483647) / 2147483647;
      };
    });
    const played = [];
    for (const rate of RATES) {
      await page.goto(new URL('partida.html?prueba', root).href);
      await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
      played.push(await page.evaluate(`(() => {
        window.prueba.manual();
        window.lot();
        document.getElementById('go').click();
        return (${play})(${JSON.stringify({ rate, seconds: SECONDS })});
      })()`));
    }
    const [usual, ...others] = played;
    assert(usual.shots > 10, `Only ${usual.shots} shots`);
    for (const [i, { seen }] of others.entries()) {
      await t.test(`${RATES[i + 1]} frames per second, against ${RATES[0]}`, () => {
        const second = usual.seen.findIndex((one, at) => one !== seen[at]) + 1;
        assert.equal(second, 0, `The match is another one from second ${second}`);
      });
    }
  });
});
