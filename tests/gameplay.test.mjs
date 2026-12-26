import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from './game.mjs';

function range(options) {
  const session = game(options);
  session.advance(3.5);
  assert.equal(session.phase, 'playing');
  return session;
}

test('The countdown prevents movement and firing', () => {
  const session = game();
  const start = session.position;
  session.advance(2, { forward: 1, fire: true });
  assert.equal(session.shots, 0);
  assert(Math.hypot(...session.position.map((v, i) => v - start[i])) < 0.05);
  session.advance(1.5);
  session.advance(0.5, { forward: 1 });
  assert(start[2] - session.position[2] > 1);
});

test('One second of Colibrí fire spends ten rounds, reloading restores the magazine', () => {
  const session = range({ cover: true });
  session.advance(1, { fire: true });
  assert.equal(session.shots, 10);
  assert.equal(session.ammo, 30);
  session.advance(0.5);
  session.advance(0.1, { reload: true });
  session.advance(3);
  assert.equal(session.ammo, 40);
});

test('A solid wall protects a rival from a burst', () => {
  const session = range({ cover: true });
  session.advance(0.5, { fire: true });
  assert(session.shots > 0);
  assert.equal(session.enemy.health, 100);
});

test('A close Colibrí body shot costs 20 health', () => {
  const session = range();
  session.advance(0.05, { fire: true });
  assert.equal(session.enemy.health, 80);
});

test('A takedown costs one life and the rival returns at full health', () => {
  const session = range({ lives: 2 });
  session.advance(1.5, { fire: true });
  assert.equal(session.downs, 1);
  assert.equal(session.enemy.lives, 1);
  assert.equal(session.enemy.alive, false);
  session.advance(31);
  assert.deepEqual(session.enemy, { health: 100, lives: 1, alive: true });
  assert.equal(session.phase, 'playing');
});

test('Losing the last life ends the match in favor of the surviving team', () => {
  const session = range();
  session.advance(2, { fire: true });
  assert.equal(session.phase, 'over');
  assert.equal(session.winner, 'red');
  assert.equal(session.enemy.lives, 0);
});

test('The player keeps the chosen character and both teams mix their three', () => {
  for (const character of ['luz', 'capitan', 'cuervo']) {
    const { roster } = game({ character, size: 4 });
    const cast = team => roster.filter(p => p.team === team).map(p => p.character);
    assert.equal(roster[0].character, character);
    assert.deepEqual(new Set(cast('red')), new Set(['luz', 'capitan', 'cuervo']));
    assert.deepEqual(new Set(cast('serpiente')), new Set(['patron', 'compa', 'comandante']));
  }
});
