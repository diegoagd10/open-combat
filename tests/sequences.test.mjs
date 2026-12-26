import assert from 'node:assert/strict';
import test from 'node:test';
import { play, reduce, sequence } from './sequences.mjs';

const count = Number(process.env.SEQUENCES ?? 150);
const first = Number(process.env.SEED ?? 1);
assert(Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(first));

function report(failing) {
  const { rule, stack, ...short } = reduce(failing);
  return `${rule}\n${stack ? `${stack}\n` : ''}Play it again with:\nSEQUENCE='${JSON.stringify(short)}' node tests/sequences.test.mjs`;
}

if (process.env.SEQUENCE) {
  test('The given sequence keeps the rules', () => assert.equal(play(JSON.parse(process.env.SEQUENCE)), null));
} else {
  test(`${count} random sequences keep the rules (seeds from ${first})`, () => {
    const total = { seconds: 0, over: 0 };
    for (let seed = first; seed < first + count; seed++) {
      const actions = sequence(seed);
      if (play(actions)) assert.fail(`Seed ${seed}: ${report(actions)}`);
      total.seconds += play.last.seconds;
      total.over += play.last.over;
    }
    console.log(`${count} sequences, ${Math.round(total.seconds / 60)} minutes of play, ${total.over} matches finished.`);
  });

  test('A broken rule is found and reduced to a few actions', () => {
    // Dying costs two lives.
    const fault = (match) => {
      for (const fighter of match.fighters) {
        const { hurt } = fighter;
        fighter.hurt = function (...args) {
          const down = hurt.apply(this, args);
          if (down) this.lives--;
          return down;
        };
      }
    };
    let seed = 3;
    while (!play(sequence(seed), fault)) assert((seed += 3) < 150, 'The fault was not found');
    const { rule, actions } = reduce(sequence(seed), fault);
    assert.equal(rule, 'A death costs one life');
    assert(actions.length <= 5, `Still ${actions.length} actions long`);
  });
}
