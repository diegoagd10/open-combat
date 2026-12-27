// The rules decide where the head is, the same way with and without a drawing, and the head is drawn there.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './page.mjs';

const POSTURES = {
  standing: {}, aiming: { aim: true }, 'looking up': { aim: true, pitch: 0.5 }, 'looking down': { aim: true, pitch: -0.5 },
  crouched: { crouch: true }, 'crouched and aiming': { crouch: true, aim: true }, sneaking: { crouch: true, forward: 1 },
  jogging: { forward: 1 }, sprinting: { forward: 1, sprint: true }, 'walking back': { forward: -1, aim: true }, 'walking sideways': { right: 1, aim: true },
  jumping: { once: true, jump: true }, 'hopping right': { once: true, dodge: 1 }, 'hopping left': { once: true, dodge: -1 },
  reloading: { once: true, reload: true }, 'switching weapon': { once: true, swap: true }, 'throwing a Piñata': { once: true, grenade: true },
};
// The radius of the head in the rules. A shot at the middle of the drawn head has to count.
const RADIUS = 0.14;
// The rules do not follow the sway of each step, so a few of those shots pass beside the head.
const ENOUGH = { posture: 0.7, character: 0.9 };

// Runs in the page. Plays each posture twice: once drawn, once with the rules alone.
function measure(postures) {
  const { match, camera, figures, frame } = window.prueba;
  match.brains.clear();
  const Vector = camera.position.constructor;
  const still = { forward: 0, right: 0, sprint: false, crouch: false, aim: false, fire: false, jump: false, dodge: 0, reload: false, swap: false, grenade: false };
  const far = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));
  const results = [];
  const others = match.fighters.filter((fighter) => fighter !== match.player);
  for (const character of new Set(others.map((fighter) => fighter.character))) {
    const fighter = others.find((one) => one.character === character);
    const figure = figures().get(fighter);
    figure.detail(true);
    const skull = [];
    figure.root.traverse((item) => {
      if (!item.isSkinnedMesh || !item.visible) return;
      const { skinIndex, skinWeight } = item.geometry.attributes;
      for (let i = 0; i < skinIndex.count; i += 8) {
        if ([0, 1, 2, 3].some((j) => skinWeight.getComponent(i, j) > 0.9 && item.skeleton.bones[skinIndex.getComponent(i, j)].name === 'mixamorigHead')) skull.push([item, i]);
      }
    });
    const middle = () => {
      const low = new Vector(Infinity, Infinity, Infinity);
      const high = low.clone().negate();
      for (const [item, i] of skull) {
        const point = item.localToWorld(item.getVertexPosition(i, new Vector()));
        low.min(point);
        high.max(point);
      }
      return low.add(high).multiplyScalar(0.5).toArray();
    };
    others.forEach((other, i) => other !== fighter && other.place(60 + i * 2, 0.15, 100, 0));
    for (const [posture, { once = false, pitch = 0, ...keys }] of Object.entries(postures)) {
      const [drawn, alone] = [true, false].map((visible) => {
        const advance = () => (visible ? frame(1 / 60) : match.step());
        const seen = [];
        fighter.revive(96, 0.15, 140, 0);
        for (let i = 0; i < 100; i++) {
          // First it stands for a moment. A press lasts one step.
          fighter.intent = { ...still, ...(i === 30 || (i > 30 && !once) ? keys : {}) };
          fighter.look.pitch = i < 30 ? 0 : pitch;
          advance();
          if (i % 3 || i < 30) continue;
          seen.push({ zones: [fighter.head, fighter.neck, fighter.muzzle].map((point) => [...point]), middle: visible ? middle() : null });
        }
        match.events = [];
        return seen;
      });
      results.push({
        character,
        posture,
        // How far the drawing moves the zones of the rules.
        moved: Math.max(...drawn.map(({ zones }, i) => Math.max(...zones.map((zone, j) => far(zone, alone[i].zones[j]))))),
        // How far the drawn head is from the head of the rules.
        off: drawn.map(({ zones, middle }) => far(zones[0], middle)),
      });
    }
  }
  return results;
}

test('The rules decide where the head is and the drawing agrees', async (t) => {
  await visit(async (page, root) => {
    await page.setViewportSize({ width: 320, height: 180 });
    await page.addInitScript(() => {
      localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
      localStorage.setItem('open-combat.partida', JSON.stringify({ size: 8 }));
    });
    await page.goto(new URL('partida.html?prueba', root).href);
    await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
    await page.evaluate(() => window.prueba.manual());
    await page.getByRole('button', { name: 'Start' }).click();
    await page.evaluate(() => {
      for (let i = 0; i < 190; i++) window.prueba.frame(1 / 60);
    });
    const results = await page.evaluate(measure, POSTURES);
    const names = [...new Set(results.map(({ character }) => character))];
    await t.test('the six characters are here', () => assert.equal(names.length, 6));
    for (const name of names) {
      const own = results.filter(({ character }) => character === name);
      await t.test(`${name} is hit in the same place with and without a drawing`, () => {
        const moved = own.filter((one) => one.moved > 0.01).map((one) => `${one.posture} ${Math.round(one.moved * 100)} cm`);
        assert.deepEqual(moved, []);
      });
      await t.test(`${name} is hit where the head is drawn`, () => {
        const off = own.map((one) => ({ ...one, hits: one.off.filter((value) => value < RADIUS).length / one.off.length }));
        const missed = off.filter(({ hits }) => hits < ENOUGH.posture).map(({ posture, hits }) => `${posture} ${Math.round(hits * 100)} %`);
        assert.deepEqual(missed, []);
        const all = own.flatMap((one) => one.off);
        const hits = all.filter((value) => value < RADIUS).length / all.length;
        assert(hits > ENOUGH.character, `Only ${Math.round(hits * 100)} % of the shots at the middle of the drawn head count`);
      });
    }
  });
});
