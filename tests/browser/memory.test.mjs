// Rule 12 of docs/architecture.md: what is made for a match is released when it ends.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './page.mjs';

const MATCHES = 5;

// Runs in the page. Plays a match to the end, with everybody drawn near and far, and returns what the graphics card keeps.
function play() {
  const { prueba } = window;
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
  for (const fighter of match.fighters) {
    if (fighter.team === match.player.team) continue;
    fighter.lives = 1;
    fighter.hurt(1000, 0);
  }
  for (let i = 0; i < 1500 && prueba.match; i++) frame(1 / 60);
  const { geometries, textures } = renderer.info.memory;
  return { ended: !prueba.match, geometries, textures };
}

test('Playing again does not fill the memory', async () => {
  await visit(async (page, root) => {
    await page.setViewportSize({ width: 320, height: 180 });
    await page.addInitScript(() => {
      localStorage.setItem('open-combat.settings', JSON.stringify({ quality: 'Baja' }));
      localStorage.setItem('open-combat.partida', JSON.stringify({ size: 4, mode: 'combate' }));
    });
    await page.goto(new URL('partida.html?prueba', root).href);
    await page.getByRole('button', { name: 'Start' }).waitFor({ timeout: 90000 });
    await page.evaluate(() => window.prueba.manual());
    const kept = [];
    for (let i = 0; i < MATCHES; i++) kept.push(await page.evaluate(play));
    assert(kept.every(({ ended }) => ended), 'A match did not end');
    assert(kept[0].textures > 50, 'Nothing was drawn');
    // Some things are made once, the first time that they are seen.
    const [, second, ...later] = kept;
    for (const one of later) assert.deepEqual(one, second, `The matches leave things behind: ${JSON.stringify(kept)}`);
  });
});
