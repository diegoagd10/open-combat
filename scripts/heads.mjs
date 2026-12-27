// Measures where the head and the neck of each character are drawn in each posture, and writes them for the rules.
// Run it after changing a character or an animation: npm run build && node scripts/heads.mjs && npm run build
import { writeFileSync } from 'node:fs';
import { visit } from '../tests/browser/page.mjs';

const FILE = 'src/partida/heads.json';
const aim = { aim: true };
// Each scene: the keys held, and the keys pressed after a second.
const SCENES = [
  [{}], [aim], [{ crouch: true }], [{ crouch: true, aim: true }],
  [{ forward: 1 }], [{ forward: 1, sprint: true }], [{ crouch: true, forward: 1 }], [{ crouch: true, forward: 1, aim: true }],
  [{ forward: 1, aim: true }], [{ forward: -1, aim: true }], [{ right: 1, aim: true }], [{ right: -1, aim: true }],
  [{}, { jump: true }], [aim, { jump: true }],
  [{}, { dodge: 1 }], [{}, { dodge: -1 }], [aim, { dodge: 1 }], [aim, { dodge: -1 }], [{ right: 1 }, { dodge: 1 }],
  // The bots hop a little slower.
  [{}, { dodge: 1 }, 'bot'], [{}, { dodge: -1 }, 'bot'],
];
// Of a cycle, and of a jump or a hop, which are quicker.
const SAMPLES = { cycle: 12, jump: 24 };

// Runs in the page. Returns, for each posture that the rules name, how far along it is and where the bones are.
function record(scenes) {
  const { match, camera, figures, frame } = window.prueba;
  match.brains.clear();
  const Vector = camera.position.constructor;
  const still = { forward: 0, right: 0, sprint: false, crouch: false, aim: false, fire: false, jump: false, dodge: 0, reload: false, swap: false, grenade: false };
  const others = match.fighters.filter((fighter) => fighter !== match.player);
  others.forEach((other, i) => other.place(60 + i * 2, 0.15, 100, 0));
  const results = {};
  for (const character of new Set(others.map((one) => one.character))) {
    const fighter = others.find((one) => one.character === character);
    const figure = figures().get(fighter);
    results[character] = {};
    for (const [load, weapon] of [['light', 'colibri'], ['heavy', 'jaguar']]) {
      if (!figure.guns[weapon]) {
        const { guns } = [...figures().values()].find(({ guns }) => guns[weapon]);
        figure.guns[weapon] = new guns[weapon].constructor(weapon, guns[weapon]);
        figure.guns[weapon].root.matrixAutoUpdate = false;
      }
      fighter.weapons = [weapon, fighter.weapons.find((name) => name !== weapon)];
      const seen = (results[character][load] = {});
      for (const [keys, press, who] of scenes) {
        fighter.human = who !== 'bot';
        fighter.revive(96, 0.15, 140, 0);
        for (let i = 0; i < 200; i++) {
          fighter.intent = { ...still, ...(i > 10 ? keys : {}), ...(i === 60 ? press : {}) };
          frame(1 / 60);
          const { name, progress, age } = fighter.posture;
          // The start of a posture that lasts still has something of the previous one. Standing starts with a longer animation.
          if (!/^(hopping|flying|landing|leaping)/.test(name) && age < (name === 'standing' ? 2.2 : 0.4)) continue;
          const { position } = figure.root;
          const [sin, cos] = [Math.sin(fighter.facing), Math.cos(fighter.facing)];
          const place = (point) => {
            const [x, z] = [point.x - position.x, point.z - position.z];
            return [point.y - position.y, -x * sin - z * cos, x * cos - z * sin];
          };
          const bone = (name) => figure.root.getObjectByName(`mixamorig${name}`).getWorldPosition(new Vector());
          (seen[name] ??= []).push([progress, ...place(bone('Head').lerp(bone('HeadTop_End'), 0.45)), ...place(bone('Neck'))]);
        }
      }
    }
    fighter.human = false;
    fighter.place(60 + others.indexOf(fighter) * 2, 0.15, 100, 0);
  }
  return results;
}

// Evenly spaced places along a posture, each one the average of what was seen around it.
function track(name, seen) {
  const cyclic = /^[A-Z]/.test(name);
  const count = /^(standing|crouched)/.test(name) ? 1 : cyclic ? SAMPLES.cycle : SAMPLES.jump;
  return Array.from({ length: count }, (_, i) => {
    const at = count === 1 ? 0 : i / (cyclic ? count : count - 1);
    const weights = seen.map(([progress]) => {
      const off = Math.abs(progress - at);
      return Math.exp(-(((cyclic ? Math.min(off, 1 - off) : off) * count * 2) ** 2)) + 1e-9 / (1e-3 + off);
    });
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    return [1, 2, 3, 4, 5, 6].map((j) => Math.round((1000 * seen.reduce((sum, one, k) => sum + one[j] * weights[k], 0)) / total));
  });
}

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
  const results = await page.evaluate(record, SCENES);
  const lines = Object.keys(results).sort().map((character) => {
    const loads = Object.entries(results[character]).map(([load, seen]) => {
      const tracks = Object.keys(seen).sort().map((name) => `      ${JSON.stringify(name)}: ${JSON.stringify(track(name, seen[name]))}`);
      return `    "${load}": {\n${tracks.join(',\n')}\n    }`;
    });
    return `  "${character}": {\n${loads.join(',\n')}\n  }`;
  });
  writeFileSync(FILE, `{\n${lines.join(',\n')}\n}\n`);
  for (const character of Object.keys(results)) console.log(character, Object.entries(results[character].heavy).map(([name, seen]) => `${name} ${seen.length}`).join(', '));
});
