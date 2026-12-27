// Plays Capture the flag as each character, takes the rival flag and looks at how it is drawn on the player who carries it.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { visit } from './page.mjs';

// Between them, the pairs put every weapon on the back.
const CAST = [
  { name: 'luz', label: 'Luz', team: 'red', weapons: ['colibri', 'jaguar'] },
  { name: 'capitan', label: 'Capitán MMGA', team: 'red', weapons: ['garza', 'colibri'] },
  { name: 'cuervo', label: 'Cuervo', team: 'red', weapons: ['jaguar', 'garza'] },
  { name: 'patron', label: 'El Patrón', team: 'serpiente', weapons: ['colibri', 'garza'] },
  { name: 'compa', label: 'El Compa', team: 'serpiente', weapons: ['garza', 'jaguar'] },
  { name: 'comandante', label: 'El Comandante', team: 'serpiente', weapons: ['jaguar', 'colibri'] },
];
const POSTURES = {
  standing: {}, aiming: { button: 'right' }, crouched: { press: 'c' }, jogging: { hold: ['w'] }, sprinting: { hold: ['w', 'Shift'] },
  'jogging left': { hold: ['a'] }, 'jogging right': { hold: ['d'] }, 'jogging back': { hold: ['s'] }, 'hopping aside': { hold: ['a'], press: ' ' }, reloading: { press: 'r', seconds: 2.7 }, 'switching weapon': { press: '2', seconds: 2 },
};
// Metres. The pole is this close to the body, and its lower end does not move further than this over the back.
const GAP = 0.08;
const SLIP = 0.06;
// The pole is 1.7 cm thick at most, so a weapon closer than this to its axis is pierced.
const PIERCED = 0.012;

const cm = (metres) => `${(metres * 100).toFixed(0)} cm`;

// Runs in the page. Reads the drawn pole, cloth, body and weapon.
function prepare() {
  const { prueba } = window;
  const { match, camera, frame } = prueba;
  match.brains.clear();
  const [player, rival] = match.fighters;
  const figure = prueba.figures().get(player);
  const Vector = camera.position.constructor;
  const chest = figure.root.getObjectByName('mixamorigSpine2');
  const banner = match.objective.banners[rival.team];
  let top = figure.root;
  while (top.parent) top = top.parent;
  const drawn = (name) => {
    const found = [];
    const look = (item) => {
      if (!item.visible) return;
      if (item.name === name) found.push(item);
      item.children.forEach(look);
    };
    look(top);
    return found;
  };
  const points = (item, step = 1) => {
    const { position } = item.geometry.attributes;
    return Array.from({ length: Math.ceil(position.count / step) }, (_, i) =>
      item.localToWorld(item.isSkinnedMesh ? item.getVertexPosition(i * step, new Vector()) : new Vector().fromBufferAttribute(position, i * step)));
  };
  // The pole closest to the player. The other flag is still at its base.
  const pole = () => {
    const ends = drawn('FlagPole').map((item) => {
      item.geometry.computeBoundingBox();
      const { min, max } = item.geometry.boundingBox;
      return [min.y, max.y].map((y) => item.localToWorld(new Vector(0, y, 0)));
    });
    const place = chest.getWorldPosition(new Vector());
    return ends.sort((a, b) => a[0].distanceTo(place) - b[0].distanceTo(place))[0];
  };
  const toPole = ([low, high], point) => {
    const way = high.clone().sub(low);
    const share = Math.min(1, Math.max(0, point.clone().sub(low).dot(way) / way.lengthSq()));
    return point.distanceTo(low.clone().addScaledVector(way, share));
  };
  const onBack = (point) => chest.worldToLocal(point.clone()).multiplyScalar(chest.getWorldScale(new Vector()).x);
  window.flag = {
    player, banner,
    go(seconds) {
      for (let i = 0; i < Math.round(seconds * 60); i++) frame(1 / 60);
    },
    start() {
      prueba.controls.release();
      prueba.controls.yaw = prueba.controls.pitch = 0;
      // The plaza is open here for more than 6 m around, so no wall moves the camera.
      player.revive(83, 0.15, 127, 0);
      rival.revive(60, 0.15, 100, 0);
      player.ammo = [5, 5];
      player.slot = 0;
    },
    take() {
      player.place(...banner.home, 0);
      frame(1 / 60);
      frame(1 / 60);
    },
    look(seconds) {
      const seen = { gap: 0, slip: 0, weapon: Infinity, covers: 0, inView: 0, frames: 0, hidden: 0 };
      let first = null;
      for (let i = 0; i < Math.round(seconds * 10); i++) {
        for (let j = 0; j < 6; j++) frame(1 / 60);
        top.updateMatrixWorld(true);
        // Through the scope the player is not drawn, and neither is the flag.
        if (!figure.root.visible) {
          seen.hidden++;
          if (toPole(pole(), chest.getWorldPosition(new Vector())) < 3) seen.covers++;
          continue;
        }
        const stick = pole();
        const body = [];
        figure.root.traverse((item) => {
          if (item.isSkinnedMesh && item.visible) body.push(...points(item, 3));
        });
        seen.gap = Math.max(seen.gap, Math.min(...body.map((point) => toPole(stick, point))));
        const end = onBack(stick[0]);
        first ??= end;
        seen.slip = Math.max(seen.slip, end.distanceTo(first));
        figure.guns[player.stored].near.traverse((item) => {
          if (item.isMesh && !player.swap) for (const point of points(item)) seen.weapon = Math.min(seen.weapon, toPole(stick, point));
        });
        const cloth = drawn('FlagCloth').map((item) => points(item)).sort((a, b) => a[0].distanceTo(stick[1]) - b[0].distanceTo(stick[1]))[0];
        const flat = [...cloth, ...Array.from({ length: 30 }, (_, k) => stick[0].clone().lerp(stick[1], k / 29))].map((point) => point.project(camera));
        if (flat.some(({ x, y, z }) => z < 1 && Math.hypot(x * camera.aspect, y) < 0.12)) seen.covers++;
        if (flat.slice(0, cloth.length).filter(({ x, y, z }) => z < 1 && Math.abs(x) < 1 && Math.abs(y) < 1).length > cloth.length / 4) seen.inView++;
        seen.frames++;
      }
      return seen;
    },
    carried: () => pole()?.[0].distanceTo(chest.getWorldPosition(new Vector())) < 1.2,
  };
}

describe('The flag is held by the player who carries it', { concurrency: 2 }, () => {
  for (const { name, label, team, weapons } of CAST) {
    test(label, (t) => visit(async (page, root) => {
      await page.setViewportSize({ width: 480, height: 270 });
      await page.addInitScript(([team, character, weapons]) => {
        localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
        localStorage.setItem('open-combat.partida', JSON.stringify({ team, character, size: 1, mode: 'bandera', weapons }));
      }, [team, name, weapons]);
      await page.goto(new URL('partida.html?prueba', root).href);
      await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
      await page.evaluate(() => window.prueba.manual());
      await page.getByRole('button', { name: 'Start' }).click();
      await page.evaluate(() => {
        for (let i = 0; i < 190; i++) window.prueba.frame(1 / 60);
      });
      await page.evaluate(prepare);
      const read = (what) => page.evaluate(`(({ player, banner, ...flag }) => (${what}))(window.flag)`);
      await page.evaluate(() => window.flag.take());
      assert(await read('player.laden && banner.carrier === player'), 'Touching the rival flag does not take it');

      for (const [posture, { button, press, hold = [], seconds = 1 }] of Object.entries(POSTURES)) {
        await t.test(posture, async () => {
          for (const key of ['w', 'a', 's', 'd', 'Shift']) await page.keyboard.up(key);
          await page.mouse.up({ button: 'right' });
          await page.evaluate(() => window.flag.start());
          await page.evaluate(() => window.flag.go(0.8));
          if (button) await page.mouse.down({ button });
          for (const key of hold) await page.keyboard.down(key);
          if (press) await page.keyboard.press(press);
          const { gap, slip, weapon, covers, inView, frames, hidden } = await read(`flag.look(${seconds})`);
          t.diagnostic(`${posture}: gap ${cm(gap)}, slip ${cm(slip)}, weapon ${cm(weapon)}, covers ${covers}, in view ${inView} of ${frames}`);
          assert(gap < GAP, `Nothing holds the pole: the body is ${cm(gap)} away`);
          assert(slip < SLIP, `The pole slides ${cm(slip)} over the back`);
          assert(weapon > PIERCED, 'The pole goes through the weapon on the back');
          assert.equal(covers, 0, `The flag covers the crosshair in ${covers} of ${frames} looks`);
          if (!button) assert(inView > (frames - hidden) / 2, `The player only sees the flag in ${inView} of ${frames} looks`);
        });
      }

      await t.test('lets go of it when going down', async () => {
        await page.evaluate(() => window.flag.start());
        await page.evaluate(() => window.flag.go(0.5));
        assert(await read('flag.carried()'), 'The flag is not on the player');
        await page.evaluate(() => window.flag.player.hurt(100, 0));
        await page.evaluate(() => window.flag.go(0.2));
        assert.equal(await read('banner.state'), 'dropped');
      });
    }));
  }
});
