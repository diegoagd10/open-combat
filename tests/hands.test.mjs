// The hands do one thing at a time: reload, switch weapon or throw. The same script and the same random keys for the six characters.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Match, TICK, arena, routes } from './game.mjs';
import { generator } from './sequences.mjs';

const CAST = { red: ['luz', 'capitan', 'cuervo'], serpiente: ['patron', 'compa', 'comandante'] };
// Seconds after a click with the Jaguar empty until its rounds are back.
const LOADED = 2;
const still = { forward: 0, right: 0, sprint: false, crouch: false, aim: false, fire: false, jump: false, dodge: 0, reload: false, swap: false, grenade: false };
const KEYS = [{ fire: true }, { aim: true }, { reload: true }, { swap: true }, { grenade: true }, { jump: true }, { dodge: 1, right: 1 }, { crouch: true }, { sprint: true, forward: 1 }, {}];

function play(team, character, seed = 1) {
  const random = generator(seed);
  const match = new Match(arena, routes, { random, team, character, weapons: ['colibri', 'jaguar'], difficulty: 'Normal', south: false, size: 1, lives: 1, human: true });
  match.brains.clear();
  const { player } = match;
  const go = (seconds, keys = {}) => {
    for (let i = 0; i < Math.round(seconds / TICK); i++) {
      // A press lasts one step. The rest stays while the key is held.
      player.intent = { ...still, ...keys, ...(i ? { reload: false, swap: false, jump: false, dodge: 0 } : {}) };
      match.step();
      match.events = [];
      const busy = Object.entries({ reload: player.reload, switch: player.swap, throw: player.toss }).filter(([, action]) => action !== null).map(([action]) => action);
      assert(busy.length < 2, `The hands do two things at once: ${busy.join(' and ')}`);
    }
  };
  go(3.1);
  return { player, random, go };
}

for (const [team, names] of Object.entries(CAST)) {
  for (const name of names) {
    test(`${name} switches to an empty weapon and only then reloads it`, () => {
      const { player, go } = play(team, name);
      player.ammo[1] = 0;
      go(1.6, { swap: true });
      go(0.1, { fire: true });
      assert(player.reload !== null, 'The click does not reload');
      go(LOADED - 0.2);
      assert.equal(player.ammo[1], 0, 'It loads too soon');
      go(0.2);
      assert.equal(player.ammo[1], 6, 'It does not load');
    });

    test(`${name} does one thing at a time with random keys`, () => {
      for (let seed = 1; seed <= 40; seed++) {
        const { player, random, go } = play(team, name, seed);
        for (let action = 0; action < 60; action++) {
          if (random() < 0.2) player.ammo[player.slot ? 0 : 1] = 0;
          go(random() < 0.4 ? 0.02 + random() * 0.2 : random() * 2, KEYS[Math.floor(random() * KEYS.length)]);
        }
      }
    });
  }
}
