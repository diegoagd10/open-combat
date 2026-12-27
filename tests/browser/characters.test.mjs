// Plays the real match as each character, with the keyboard and the mouse, and looks at the rules and at what is drawn.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { visit } from './page.mjs';

const CAST = [
  { name: 'luz', label: 'Luz', team: 'red', voice: 'mujer', height: 1.73 },
  { name: 'capitan', label: 'Capitán MMGA', team: 'red', voice: 'militar', height: 1.8 },
  { name: 'cuervo', label: 'Cuervo', team: 'red', voice: 'operador', height: 1.8 },
  { name: 'patron', label: 'El Patrón', team: 'serpiente', voice: 'hombre', height: 1.8 },
  { name: 'compa', label: 'El Compa', team: 'serpiente', voice: 'barrio', height: 1.8 },
  { name: 'comandante', label: 'El Comandante', team: 'serpiente', voice: 'policia', height: 1.8 },
];
// The same numbers for everyone, apart from the game's data. If a rule changes on purpose, change it in docs/juego.md too.
const AGREED = {
  jog: 4.3, sprint: 7.5, rounds: 10, magazine: 40, reload: 2.8, swap: 2.1,
  health: 100, chest: 20, grenades: 2, respawn: 30, protection: 2,
};
const POSTURES = {
  standing: {}, aiming: { button: 'right' }, crouched: { press: 'c', lower: 0.25 }, jogging: { hold: ['w'], speed: AGREED.jog }, sprinting: { hold: ['w', 'Shift'], speed: AGREED.sprint },
};

const near = (value, wanted, slack, text) => assert(Math.abs(value - wanted) <= slack, `${text}: ${value.toFixed(2)}, agreed ${wanted}`);

// Runs in the page. It only moves the clock, puts the two players in their places and reads what the game shows.
function prepare() {
  const { prueba } = window;
  const { match } = prueba;
  match.brains.clear();
  const [player, rival] = match.fighters;
  const figure = prueba.figures().get(player);
  const Vector = prueba.camera.position.constructor;
  const node = (name) => figure.root.getObjectByName(`mixamorig${name}`);
  const place = (name) => node(name).getWorldPosition(new Vector());
  const heard = [];
  const { at } = prueba.sounds;
  prueba.sounds.at = function (name, ...rest) {
    heard.push(name);
    return at.call(this, name, ...rest);
  };
  const points = (keep) => {
    const list = [];
    figure.root.traverse((item) => {
      if (!item.isSkinnedMesh || !item.visible) return;
      for (let i = 0; i < item.geometry.attributes.position.count; i += 4) if (keep(item, i)) list.push([item, i]);
    });
    return list;
  };
  const body = points(() => true);
  // The points of the mesh that move with the bone of the head.
  const skull = points(({ geometry: { attributes: { skinIndex, skinWeight } }, skeleton }, i) =>
    [0, 1, 2, 3].some((j) => skinWeight.getComponent(i, j) > 0.9 && skeleton.bones[skinIndex.getComponent(i, j)].name === 'mixamorigHead'));
  const limits = (list) => {
    const low = new Vector(Infinity, Infinity, Infinity);
    const high = low.clone().negate();
    for (const [item, i] of list) {
      const point = item.localToWorld(item.getVertexPosition(i, new Vector()));
      low.min(point);
      high.max(point);
    }
    return { low, high };
  };
  window.kit = {
    match, player, rival, heard,
    go(seconds) {
      for (let i = 0; i < Math.round(seconds * 60); i++) prueba.frame(1 / 60);
    },
    start() {
      prueba.controls.release();
      prueba.controls.yaw = prueba.controls.pitch = 0;
      player.revive(96, 0.15, 140, 0);
      rival.revive(96, 0.15, 128, Math.PI);
      player.protection = rival.protection = 0;
      heard.length = 0;
    },
    drawn() {
      const { low, high } = limits(body);
      return { top: high.y - player.body.y, bottom: low.y - player.body.y };
    },
    // What a shot at the middle of the drawn head hits.
    headshot() {
      const { low, high } = limits(skull);
      const target = low.add(high).multiplyScalar(0.5);
      const from = rival.eye;
      const way = [target.x - from[0], target.y - from[1], target.z - from[2]];
      const length = Math.hypot(...way);
      const hit = match.trace(rival, from, way.map((value) => value / length), 50);
      return hit.fighter === player && hit.head;
    },
    // Where the barrel is, as seen from the hand that carries the weapon.
    barrel() {
      const turn = node('RightHand').getWorldQuaternion(prueba.camera.quaternion.clone()).invert();
      return figure.guns[player.held].exit.getWorldPosition(new Vector()).sub(place('RightHand')).applyQuaternion(turn).toArray();
    },
    // How far the left hand travels in the next seconds, apart from the movement of the body.
    travel(seconds) {
      const low = new Vector(Infinity, Infinity, Infinity);
      const high = low.clone().negate();
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        prueba.frame(1 / 60);
        const hand = place('LeftHand').sub(place('Spine2'));
        low.min(hand);
        high.max(hand);
      }
      return high.distanceTo(low);
    },
    shootAtChest() {
      rival.place(96, 0.15, 134, Math.PI);
      const from = rival.eye;
      const [, y, z] = player.chest;
      rival.look.pitch = Math.atan2(y - from[1], z - from[2]);
      rival.aim = 1;
      rival.intent = { ...rival.intent, aim: true, fire: true };
      prueba.frame(1 / 60);
      rival.intent = { ...rival.intent, fire: false };
      prueba.frame(1 / 60);
    },
  };
}

describe('Each character plays by the same rules and is drawn where it is hit', { concurrency: 2 }, () => {
  for (const { name, label, team, voice, height } of CAST) {
    test(label, (t) => visit(async (page, root) => {
      await page.setViewportSize({ width: 480, height: 270 });
      await page.addInitScript(([team, character]) => {
        localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
        localStorage.setItem('open-combat.partida', JSON.stringify({ team, character, size: 1, lives: 3, weapons: ['colibri', 'jaguar'] }));
      }, [team, name]);
      await page.goto(new URL('partida.html?prueba', root).href);
      await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
      await page.evaluate(() => window.prueba.manual());
      await page.getByRole('button', { name: 'Start' }).click();
      await page.evaluate(() => {
        for (let i = 0; i < 190; i++) window.prueba.frame(1 / 60);
      });
      await page.evaluate(prepare);
      const go = (seconds) => page.evaluate((seconds) => window.kit.go(seconds), seconds);
      const read = (what) => page.evaluate(`(({ match, player, heard, ...kit }) => (${what}))(window.kit)`);
      const start = async () => {
        for (const key of ['w', 'Shift']) await page.keyboard.up(key);
        for (const button of ['left', 'right']) await page.mouse.up({ button });
        await page.evaluate(() => window.kit.start());
        await go(0.8);
        await page.evaluate(() => window.kit.start());
      };

      let standing;
      await t.test('is itself', async () => {
        await start();
        await go(0.5);
        assert.equal(await read('player.character'), name);
        const { top, bottom } = await read('kit.drawn()');
        // Nobody stands completely upright with a weapon.
        assert(top > height - 0.15 && top < height + 0.03, `It is drawn ${top.toFixed(2)} m tall, agreed ${height}`);
        standing = top;
        near(bottom, 0, 0.06, 'Its feet are not on the ground');
      });

      const barrels = [];
      for (const [posture, { button, press, hold = [], speed, lower }] of Object.entries(POSTURES)) {
        await t.test(posture, async () => {
          await start();
          if (button) await page.mouse.down({ button });
          if (press) await page.keyboard.press(press);
          for (const key of hold) await page.keyboard.down(key);
          const from = await read('player.body.z');
          let missed = 0;
          for (let i = 0; i < 10; i++) {
            await go(0.1);
            if (!(await read('kit.headshot()'))) missed++;
          }
          if (speed) near(from - (await read('player.body.z')), speed, 0.15, 'Metres in a second');
          if (lower) assert((await read('kit.drawn().top')) < standing - lower, 'It is not drawn crouched');
          barrels.push(await read('kit.barrel()'));
          assert.equal(missed, 0, `${missed} of 10 shots at the drawn head miss it`);
        });
      }

      await t.test('carries the weapon in the hand', () => {
        for (const barrel of barrels) {
          const slip = Math.hypot(...barrel.map((value, i) => value - barrels[0][i]));
          assert(slip < 0.02, `The weapon moves ${(slip * 100).toFixed(0)} cm away from the hand`);
        }
      });

      await t.test('fires and reloads', async () => {
        await start();
        await page.mouse.down();
        await go(0.99);
        await page.mouse.up();
        near(AGREED.magazine - (await read('player.ammo[0]')), AGREED.rounds, 1, 'Rounds in a second');
        await go(0.5);
        await page.keyboard.press('r');
        const travel = await read(`kit.travel(${AGREED.reload - 0.1})`);
        assert(await read('player.reload !== null'), 'It reloads too soon');
        await go(0.2);
        assert.deepEqual(await read('[player.reload, player.ammo[0]]'), [null, AGREED.magazine]);
        assert(travel > 0.4, `The hand moves ${(travel * 100).toFixed(0)} cm during the reload`);
      });

      await t.test('switches weapon', async () => {
        await start();
        await page.keyboard.press('2');
        const travel = await read(`kit.travel(${AGREED.swap - 0.1})`);
        assert(await read('player.swap !== null'), 'It switches too soon');
        await go(0.2);
        assert.deepEqual(await read('[player.swap, player.held]'), [null, 'jaguar']);
        assert(travel > 0.4, `The hand moves ${(travel * 100).toFixed(0)} cm during the switch`);
      });

      await t.test('throws one Piñata', async () => {
        await start();
        await page.keyboard.press('g');
        const travel = await read('kit.travel(1.2)');
        assert.deepEqual(await read('[player.grenades, match.projectiles.length]'), [AGREED.grenades - 1, 1]);
        assert(travel > 0.4, `The hand moves ${(travel * 100).toFixed(0)} cm during the throw`);
        await go(3);
      });

      await t.test('is hurt, goes down and returns', async () => {
        await start();
        await page.evaluate(() => window.kit.shootAtChest());
        assert.equal(await read('player.health'), AGREED.health - AGREED.chest);
        const voices = await read("heard.filter((sound) => sound.startsWith('dano-'))");
        assert(voices.length > 0 && voices.every((sound) => sound.startsWith(`dano-${voice}-`)), `It complains with ${voices}`);
        await page.evaluate(() => window.kit.player.hurt(100, 0));
        await go(AGREED.respawn - 0.1);
        assert.equal(await read('player.alive'), false, 'It returns too soon');
        await go(0.2);
        assert.deepEqual(await read('[player.alive, player.health]'), [true, AGREED.health]);
        await go(AGREED.protection - 0.3);
        assert(await read('player.protection > 0'), 'It loses the protection too soon');
        await go(0.4);
        assert.equal(await read('player.protection'), 0);
      });
    }));
  }
});
