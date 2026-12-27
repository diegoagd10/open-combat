// Each character holds each weapon with both hands and points it where it looks.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './page.mjs';

const WEAPONS = ['colibri', 'jaguar', 'garza'];
// Metres from each wrist to the closest point of the weapon. The palm is in between.
const REACH = 0.08;
// Degrees between the look and the line from the stock to the muzzle. The stock of the Colibrí hangs below the barrel.
const ASTRAY = 20;

// Runs in the page. Aims with each weapon and measures what is drawn.
function measure(weapons) {
  const { match, camera, figures, frame } = window.prueba;
  match.brains.clear();
  const Vector = camera.position.constructor;
  const still = { forward: 0, right: 0, sprint: false, crouch: false, aim: false, fire: false, jump: false, dodge: 0, reload: false, swap: false, grenade: false };
  const others = match.fighters.filter((fighter) => fighter !== match.player);
  others.forEach((other, i) => other.place(60 + i * 2, 0.15, 100, 0));
  const results = [];
  for (const character of new Set(others.map((fighter) => fighter.character))) {
    for (const weapon of weapons) {
      const fighter = others.find((one) => one.character === character);
      const figure = figures().get(fighter);
      // Each fighter carries two weapons. The third is a copy of someone else's.
      if (!figure.guns[weapon]) {
        const { guns } = [...figures().values()].find(({ guns }) => guns[weapon]);
        figure.guns[weapon] = new guns[weapon].constructor(weapon, guns[weapon]);
        figure.guns[weapon].root.matrixAutoUpdate = false;
      }
      fighter.weapons = [weapon, fighter.weapons.find((name) => name !== weapon)];
      fighter.revive(96, 0.15, 140, 0);
      for (let i = 0; i < 60; i++) {
        fighter.intent = { ...still, aim: true };
        frame(1 / 60);
      }
      const gun = figure.guns[weapon];
      const points = [];
      gun.near.traverse((item) => {
        const { position } = item.geometry?.attributes ?? {};
        if (position) for (let i = 0; i < position.count; i++) points.push(item.localToWorld(new Vector().fromBufferAttribute(position, i)));
      });
      const [right, left] = ['Right', 'Left'].map((side) => {
        const wrist = figure.root.getObjectByName(`mixamorig${side}Hand`).getWorldPosition(new Vector());
        return Math.min(...points.map((point) => point.distanceTo(wrist)));
      });
      const muzzle = gun.exit.getWorldPosition(new Vector());
      // From the furthest point behind to the muzzle.
      const stock = points.reduce((far, point) => (point.distanceTo(muzzle) > far.distanceTo(muzzle) ? point : far));
      const barrel = muzzle.clone().sub(stock).normalize();
      const astray = (barrel.angleTo(new Vector(...fighter.direction)) * 180) / Math.PI;
      results.push({ character, weapon, right, left, astray });
      fighter.place(60 + others.indexOf(fighter) * 2, 0.15, 100, 0);
    }
  }
  return results;
}
test('Each character holds each weapon with both hands and points it where it looks', async (t) => {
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
    const results = await page.evaluate(measure, WEAPONS);
    assert.equal(results.length, 6 * WEAPONS.length);
    for (const { character, weapon, right, left, astray } of results) {
      await t.test(`${character} with ${weapon}`, () => {
        for (const [side, gap] of Object.entries({ right, left })) assert(gap < REACH, `The ${side} hand is ${(gap * 100).toFixed(0)} cm from the weapon`);
        assert(astray < ASTRAY, `The weapon points ${astray.toFixed(0)} degrees away from the look`);
      });
    }
  });
});
