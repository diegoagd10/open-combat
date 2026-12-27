// The rules decide where the head is, the same way with and without a drawing, and a shot at the head on the screen counts.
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
// Share of the shots at the middle of the drawn head that have to count, and share of the shots fired by the player.
// In the quickest jumps a few pass beside it.
const ENOUGH = { posture: 0.75, character: 0.9, fired: 0.95 };

// Runs in the page. Plays each posture twice: once drawn, once with the rules alone.
function measure(postures) {
  const { match, camera, figures, frame } = window.prueba;
  match.brains.clear();
  const Vector = camera.position.constructor;
  const still = { forward: 0, right: 0, sprint: false, crouch: false, aim: false, fire: false, jump: false, dodge: 0, reload: false, swap: false, grenade: false };
  const far = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));
  const step = match.step.bind(match);
  // Nothing of the map gets in the way of the shot.
  const open = (shot) => {
    const { solids } = match;
    solids.ray = () => ({ distance: Infinity, normal: [0, 1, 0], box: null });
    const result = shot();
    delete solids.ray;
    return result;
  };
  const aimAt = (point) => {
    const origin = match.player.eye;
    const length = far(point, origin);
    return { origin, way: point.map((value, i) => (value - origin[i]) / length) };
  };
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
    match.player.place(101, 0.15, 137, 0);
    for (const [posture, { once = false, pitch = 0, ...keys }] of Object.entries(postures)) {
      const [drawn, alone] = [true, false].map((visible) => {
        const advance = () => (visible ? frame(1 / 60) : match.step());
        const seen = [];
        let aimed = null;
        fighter.revive(96, 0.15, 140, 0);
        figure.phase = 0;
        for (let i = 0; i < 100; i++) {
          // First it stands for a moment. A press lasts one step.
          fighter.intent = { ...still, ...(i === 30 || (i > 30 && !once) ? keys : {}) };
          fighter.look.pitch = i < 30 ? 0 : pitch;
          // The player aims at what one frame shows, and the shot is checked after the next step, before drawing again.
          match.step = () => {
            step();
            if (!aimed) return;
            const { origin, way } = aimed;
            const hit = open(() => match.trace(match.player, origin, way, 50, undefined, match.aimFrom.drawn));
            seen.at(-1).hit = hit.fighter === fighter && hit.head;
            aimed = null;
          };
          advance();
          if (i % 3 || i < 30) continue;
          seen.push({ zones: [fighter.head, fighter.neck, fighter.muzzle].map((point) => [...point]) });
          if (visible) aimed = aimAt(middle());
        }
        match.step = step;
        match.events = [];
        return seen;
      });
      results.push({
        character,
        posture,
        // How far the drawing moves the zones of the rules.
        moved: Math.max(...drawn.map(({ zones }, i) => Math.max(...zones.map((zone, j) => far(zone, alone[i].zones[j]))))),
        // Whether a shot at the middle of the drawn head counts.
        hits: drawn.flatMap(({ hit }) => hit ?? []),
      });
    }
  }
  return results;
}

// Runs in the page. The player fires, without spread, at the head that the last frame shows.
function shoot(postures) {
  const { match, camera, figures, frame } = window.prueba;
  const Vector = camera.position.constructor;
  const { player } = match;
  Object.defineProperty(player, 'spread', { get: () => 0 });
  const rest = { ...player.intent, forward: 0, right: 0, sprint: false, crouch: false, aim: false, fire: false, jump: false, dodge: 0, reload: false, swap: false, grenade: false };
  // Nothing of the map gets in the way of the shots.
  match.solids.ray = () => ({ distance: Infinity, normal: [0, 1, 0], box: null });
  match.solids.clear = () => true;
  let fire = false;
  const step = match.step.bind(match);
  let fired = 0;
  let heads = 0;
  match.step = () => {
    const { shots } = player;
    player.intent = { ...rest, aim: true, fire };
    step();
    if (player.shots === shots) return;
    fired++;
    if (match.events.some((event) => event.type === 'hurt' && event.shooter === player && event.head)) heads++;
  };
  const rivals = match.fighters.filter(({ team }) => team !== player.team);
  for (const rival of rivals) {
    rivals.forEach((other, i) => other !== rival && other.place(60 + i * 2, 0.15, 100, 0));
    const bone = (name) => figures().get(rival).root.getObjectByName(`mixamorig${name}`).getWorldPosition(new Vector());
    Object.values(postures).forEach(({ once = false, pitch = 0, ...keys }, turn) => {
      for (const wait of [36, 47]) {
        player.revive(101, 0.15, 137, 0);
        rival.revive(96, 0.15, 140, turn * 1.57);
        for (let i = 0; i <= wait; i++) {
          rival.protection = 0;
          rival.intent = { ...rest, ...(i === 26 || (i > 26 && !once) ? keys : {}) };
          rival.look.pitch = i < 26 ? 0 : pitch;
          fire = i === wait;
          if (fire) {
            const target = bone('Head').lerp(bone('HeadTop_End'), 0.45).toArray();
            const origin = player.eye;
            const length = Math.hypot(...target.map((value, j) => value - origin[j]));
            match.aimFrom = { ...match.aimFrom, origin, direction: target.map((value, j) => (value - origin[j]) / length) };
          }
          frame(1 / 60);
        }
        fire = false;
      }
    });
  }
  match.step = step;
  return { fired, heads };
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
        const share = (hits) => hits.filter(Boolean).length / hits.length;
        const missed = own.filter(({ hits }) => share(hits) < ENOUGH.posture).map(({ posture, hits }) => `${posture} ${Math.round(share(hits) * 100)} %`);
        assert.deepEqual(missed, []);
        const all = share(own.flatMap(({ hits }) => hits));
        assert(all > ENOUGH.character, `Only ${Math.round(all * 100)} % of the shots at the middle of the drawn head count`);
      });
    }
    await t.test('the player hits the head of who moves', async () => {
      const { fired, heads } = await page.evaluate(shoot, POSTURES);
      assert(fired > 150, `Only ${fired} shots`);
      assert(heads / fired > ENOUGH.fired, `${heads} of ${fired} shots at the drawn head count`);
    });
  });
});
