import assert from 'node:assert/strict';
import test from 'node:test';
import { visit } from './page.mjs';

async function open(page, root) {
  await page.goto(new URL('#principal', root).href);
  await page.locator('[data-to="partida"]').click();
  await page.locator('#partida').waitFor();
}
const value = (page, id) => page.locator(id).inputValue();
const options = (page, id) => page.locator(`${id} option`).allTextContents();

test('New match offers every option and remembers the choice', () => visit(async (page, root) => {
  await open(page, root);
  await page.locator('#first').selectOption('garza');
  await page.locator('#second').selectOption('garza');
  assert.equal(await value(page, '#first'), 'jaguar');
  assert.deepEqual([await value(page, '#size'), await value(page, '#lives')], ['4', '2']);
  assert.deepEqual(await options(page, '#size'), ['1 vs 1', '2 vs 2', '4 vs 4', '8 vs 8']);
  assert.deepEqual(await options(page, '#lives'), ['1', '2', '3', '4', '5']);
  assert.deepEqual(await options(page, '#mode'), ['Team combat', 'Capture the flag', 'Hotspot']);
  for (const [mode, brief] of [['bandera', /rival flag/], ['punto', /zone/]]) {
    await page.locator('#mode').selectOption(mode);
    assert(await page.locator('#lives').isHidden(), 'Lives are offered in a mode without them');
    assert.match(await page.locator('#brief').textContent(), brief);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('open-combat.partida')).mode), mode);
    assert(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight), `New match does not fit at 1280 × 720 in ${mode}`);
  }
  await page.locator('#mode').selectOption('combate');
  assert(await page.locator('#lives').isVisible());
  await page.locator('#size').selectOption('8');
  await page.locator('#lives').selectOption('5');
  assert.deepEqual(await options(page, '#character'), ['Luz', 'Capitán MMGA', 'Cuervo']);
  await page.locator('#character').selectOption('capitan');
  await page.locator('#team').selectOption('serpiente');
  assert.deepEqual(await options(page, '#character'), ['El Patrón', 'El Compa', 'El Comandante']);
  assert.equal(await value(page, '#character'), 'patron');
  await page.locator('#character').selectOption('comandante');

  await page.goto('about:blank');
  await open(page, root);
  assert.equal(await value(page, '#team'), 'serpiente');
  assert.equal(await value(page, '#character'), 'comandante');
  assert.deepEqual([await value(page, '#size'), await value(page, '#lives')], ['8', '5']);
  await page.keyboard.press('Enter');
  await page.frameLocator('#game').getByText('8 VS 8 MATCH').waitFor();
}));
