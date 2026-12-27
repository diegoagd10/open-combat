// A character added to the game has to be added to the test that plays the match as each one.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Match, arena, routes } from './game.mjs';

test('Every character of the game is in the test of the characters', () => {
  const random = () => 0.5;
  const match = new Match(arena, routes, { random, team: 'red', weapons: ['colibri', 'jaguar'], difficulty: 'Normal', south: false, size: 8, lives: 1, human: true });
  const playing = [...new Set(match.fighters.map(({ character }) => character))].sort();
  const source = readFileSync('tests/browser/characters.test.mjs', 'utf8');
  const tested = [...source.matchAll(/\{ name: '(\w+)', label:/g)].map(([, name]) => name).sort();
  assert.deepEqual(tested, playing);
});
