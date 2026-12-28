// Rule 12 of docs/architecture.md: what is made for a match is released before the next one.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './page.mjs';

const MATCHES = 5;
const MODES = ['combate', 'bandera', 'punto'];

// Runs in the page. Plays a match to the end, with everybody drawn near and far and the flag or the zone in use, and returns what the graphics card keeps.
function play() {
  const { prueba } = window;
  // The same chance in each match, so that nothing is seen for the first time in a late one. Only the side of the map changes, in turns.
  let value = 31827;
  Math.random = () => (value = (value * 48271) % 2147483647) / 2147483647;
  document.getElementById('go').click();
  const { match, renderer, figures, frame, draw } = prueba;
  match.brains.clear();
  for (let i = 0; i < 200; i++) frame(1 / 60);
  for (const near of [true, false]) {
    for (const figure of figures().values()) {
      figure.root.visible = true;
      figure.detail(near);
      figure.root.traverse((item) => (item.frustumCulled = false));
    }
    draw();
  }
  const { objective, player } = match;
  let used = !objective;
  if (objective) {
    // The player takes the rival flag, or the zone moves. After that, the time runs out.
    if (objective.banners) player.body = { ...player.body, ...(([x, y, z]) => ({ x, y, z }))(objective.banners[player.team === 'red' ? 'serpiente' : 'red'].point) };
    else objective.left = 0.01;
    for (let i = 0; i < 60; i++) {
      frame(1 / 60);
      used ||= objective.banners ? objective.banners[player.team === 'red' ? 'serpiente' : 'red'].state === 'carried' : objective.left > 1;
    }
    draw();
    match.time = objective.limit;
  } else for (const fighter of match.fighters) {
    if (fighter.team === match.player.team) continue;
    fighter.lives = 1;
    fighter.hurt(1000, 0);
  }
  for (let i = 0; i < 1500 && prueba.match; i++) frame(1 / 60);
  const { geometries, textures } = renderer.info.memory;
  return { ended: !prueba.match, used, geometries, textures };
}

for (const mode of MODES) test(`Playing ${mode} again does not fill the memory`, async () => {
  await visit(async (page, root) => {
    await page.setViewportSize({ width: 320, height: 180 });
    await page.addInitScript((mode) => {
      localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
      localStorage.setItem('open-combat.partida', JSON.stringify({ size: 4, mode }));
    }, mode);
    await page.goto(new URL('partida.html?prueba', root).href);
    await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
    await page.evaluate(() => window.prueba.manual());
    const kept = [];
    for (let i = 0; i < MATCHES; i++) kept.push(await page.evaluate(play));
    assert(kept.every(({ ended }) => ended), 'A match did not end');
    assert(kept.every(({ used }) => used), 'The flag was not taken or the zone did not move');
    assert(kept[0].textures > 50, 'Nothing was drawn');
    // Some things are made once, the first time that they are seen. The first two matches start from both sides.
    const [, second, ...later] = kept;
    for (const one of later) assert.deepEqual(one, second, `The matches leave things behind: ${JSON.stringify(kept)}`);
  });
});
