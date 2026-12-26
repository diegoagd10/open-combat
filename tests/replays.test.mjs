import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from './game.mjs';

const scenarios = [
  { seed: 31676, size: 1, lives: 1, difficulty: 'Normal', south: true },
  { seed: 7919, size: 2, lives: 2, difficulty: 'Fácil', weapons: ['jaguar', 'garza'] },
  { seed: 23757, size: 4, lives: 1, difficulty: 'Difícil', weapons: ['garza', 'colibri'] },
];
const count = Number(process.env.MATCHES ?? scenarios.length);
assert(Number.isSafeInteger(count) && count > 0);
for (let i = 0; i < count; i++) {
  const scenario = scenarios[i % scenarios.length];
  const seed = scenario.seed + Math.floor(i / scenarios.length) * 101;
  const { size, lives } = scenario;
  test(`Bots finish ${size}v${size} with consistent lives and results (seed ${seed})`, () => {
    const session = game({ ...scenario, seed, bots: true });
    for (let second = 0; second < 900 && session.phase !== 'over'; second++) {
      session.advance(1);
      const players = session.roster;
      for (const p of players) {
        assert(p.spot.every(Number.isFinite), 'Invalid player position');
        assert(p.lives >= 0 && p.lives <= lives && p.health >= 0 && p.health <= 100);
      }
      assert.equal(players.reduce((sum, p) => sum + lives - p.lives, 0), session.downs);
    }
    assert.equal(session.phase, 'over');
    const remaining = new Set(session.roster.filter(p => p.lives > 0).map(p => p.team));
    assert.deepEqual([...remaining], session.winner ? [session.winner] : []);
  });
}
