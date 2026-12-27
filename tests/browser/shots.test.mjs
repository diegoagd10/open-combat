// Plays the real match with the mouse: aims past a truck and over a crate, shoots, and looks where the bullet ends.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './page.mjs';

// Each place is beside its cover. `reach`: how far the bullet gets at least, or at most if the cover has to stop it.
const TRUCK_FRONT = { place: [99.04, 0.15, 65.88], yaw: 4.62, pitch: 0.24 };
const TRUCK_CORNER = { place: [101.55, 0.15, 74.1], yaw: 0, pitch: 0 };
const BEHIND_TRUCK = { place: [101.34, 0.15, 74.1], yaw: 0, pitch: 0 };
const CRATE = { place: [91.7, 0.15, 114.95], yaw: 0, pitch: 0 };
const SCENES = [
  { name: 'Beside the sloped cab of a truck, the bullet does not stop in the air', character: 'patron', ...TRUCK_FRONT, least: 12 },
  { name: 'Leaning out from the corner of a truck, the bullet passes', character: 'luz', ...TRUCK_CORNER, least: 20 },
  { name: 'With the crosshair above a crate, the bullet of Luz passes over it', character: 'luz', ...CRATE, least: 6 },
  { name: 'With the gun above a crate, the bullet of El Patrón passes over it', character: 'patron', ...CRATE, least: 6 },
  { name: 'Hidden behind a truck, with only the camera outside, the truck stops the bullet', character: 'luz', ...BEHIND_TRUCK, most: 2 },
  { name: 'With the crosshair on a crate, the crate stops the bullet', character: 'luz', ...CRATE, pitch: -0.3, most: 2 },
];

for (const character of ['luz', 'patron']) {
  test(`Bullets and cover as ${character}`, { timeout: 180000 }, async (t) => {
    await visit(async (page, url) => {
      await page.addInitScript((character) => {
        localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
        localStorage.setItem('open-combat.partida', JSON.stringify({ team: character === 'luz' ? 'red' : 'serpiente', character, size: 1, lives: 3 }));
      }, character);
      await page.goto(new URL('partida.html?prueba', url).href);
      await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
      await page.evaluate(() => window.prueba.manual());
      await page.getByRole('button', { name: 'Start' }).click();
      await page.evaluate(() => {
        const { match, frame } = window.prueba;
        for (let i = 0; i < 190; i++) frame(1 / 60);
        match.brains.clear();
        // Without spread, the bullet has one place to go.
        match.scatter = (way) => way;
        const { shoot } = match;
        match.shoot = function (...given) {
          shoot.apply(this, given);
          window.bullet ??= this.events.findLast(({ type }) => type === 'shot').impacts[0].point;
        };
      });
      await page.mouse.move(640, 360);
      const play = (frames, scene) => page.evaluate(({ frames, yaw, pitch }) => {
        const { controls, frame } = window.prueba;
        for (let i = 0; i < frames; i++) {
          Object.assign(controls, { yaw, pitch });
          frame(1 / 60);
        }
      }, { frames, ...scene });
      for (const scene of SCENES.filter((item) => item.character === character)) {
        await t.test(scene.name, async () => {
          await page.evaluate(({ place, yaw }) => {
            const { match } = window.prueba;
            match.fighters[1].place(20, 0.15, 134, 0);
            match.player.revive(...place, yaw);
            match.player.protection = 0;
            window.bullet = null;
          }, scene);
          await page.mouse.down({ button: 'right' });
          await play(60, scene);
          await page.mouse.down();
          await play(3, scene);
          await page.mouse.up();
          await play(3, scene);
          await page.mouse.up({ button: 'right' });
          const end = await page.evaluate(() => window.bullet);
          assert(end, 'No shot');
          const reach = Math.hypot(end[0] - scene.place[0], end[2] - scene.place[2]);
          if (scene.least) assert(reach > scene.least, `The bullet ends ${reach.toFixed(1)} m away`);
          else assert(reach < scene.most, `The bullet ends ${reach.toFixed(1)} m away`);
        });
      }
    });
  });
}
