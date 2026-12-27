// The rules of docs/architecture.md that can be checked without a browser.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { relative } from 'node:path';
import test from 'node:test';
import { Match, arena, routes } from './game.mjs';

// Git also lists the files that were moved or removed a moment ago.
const files = (...paths) => execFileSync('git', ['ls-files', '-co', '--exclude-standard', ...paths], { encoding: 'utf8' }).split('\n').filter((file) => file && existsSync(file));

// The match, with everything it imports, read as if there were no browser.
const COMPILE = ['--ignoreConfig', '--noEmit', '--strict', '--target', 'esnext', '--lib', 'esnext', '--module', 'esnext', '--moduleResolution', 'bundler',
  '--resolveJsonModule', '--types', '', '--pretty', 'false', 'src/partida/partida.ts'];

test('The rules of the game do not know the drawing, the screen or the sound', () => {
  const compile = (...options) => spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', ...options, ...COMPILE], { encoding: 'utf8' });
  const read = compile('--listFilesOnly').stdout.split('\n').filter(Boolean).map((file) => relative(process.cwd(), file));
  assert(read.includes('src/partida/combatiente.ts'), 'The files of the rules were not found');
  const packages = read.filter((file) => file.includes('node_modules/') && !/\/lib\.[\w.]+\.d\.ts$/.test(file));
  assert.deepEqual(packages, [], 'The rules import a package');
  const { stdout, status } = compile();
  assert.equal(status, 0, `The rules use something that only exists in a browser:\n${stdout}`);
});

test('No character has code of its own', () => {
  const data = readFileSync('src/partida/datos.ts', 'utf8');
  const names = data.match(/type CharacterName = ([^;]+);/)[1].match(/\w+/g);
  assert(names.length >= 6);
  // As a text, as a property or as a key of a table.
  const any = `(?:${names.join('|')})`;
  const named = new RegExp(`(['"\`])${any}\\1|\\.${any}\\b|(?<![\\w.])${any}\\s*:`);
  // The effects demo is a page apart from the game.
  const game = files('src').filter((file) => file.endsWith('.ts') && !['src/partida/datos.ts', 'src/efectos/demo.ts'].includes(file));
  const own = game.flatMap((file) => readFileSync(file, 'utf8').split('\n').flatMap((line, i) => (named.test(line) ? [`${file}:${i + 1} ${line.trim()}`] : [])));
  assert.deepEqual(own, [], 'Put what is different about a character in CHARACTERS, in datos.ts');
});

test('Every character offers nearly the same target', () => {
  const match = new Match(arena, routes, { random: () => 0.5, team: 'red', weapons: ['colibri', 'jaguar'], difficulty: 'Normal', south: false, size: 8, lives: 1, human: true });
  match.brains.clear();
  while (match.phase === 'countdown') match.step();
  const { player } = match;
  const still = { ...player.intent };
  const others = match.fighters.filter((fighter) => fighter !== player);
  const POSTURES = { standing: {}, aiming: { aim: true }, crouched: { crouch: true }, jogging: { forward: 1 }, sprinting: { forward: 1, sprint: true } };
  for (const [posture, keys] of Object.entries(POSTURES)) {
    const seen = {};
    for (const character of new Set(others.map((one) => one.character))) {
      const fighter = others.find((one) => one.character === character);
      others.forEach((other, i) => other.place(60 + i * 2, 0.15, 100, 0));
      let [body, head] = [0, 0];
      for (const facing of [0, Math.PI / 2, Math.PI]) {
        fighter.place(96, 0.15, 130, facing);
        for (let i = 0; i < 40; i++) {
          fighter.intent = { ...still, ...keys };
          match.step();
        }
        // Parallel shots, 2 cm apart, over the whole body.
        const [x, y, z] = fighter.spot;
        for (let up = 0; up < 2; up += 0.02) {
          for (let aside = -1; aside <= 1; aside += 0.02) {
            const hit = match.trace(player, [x + aside, y + up, z + 4], [0, 0, -1], 8);
            if (hit.fighter !== fighter) continue;
            body++;
            if (hit.head) head++;
          }
        }
      }
      seen[character] = { body, head };
    }
    for (const part of ['body', 'head']) {
      const all = Object.values(seen).map((one) => one[part]);
      // Luz is 7 cm shorter, and offers up to a sixth less.
      assert(Math.min(...all) > 0.8 * Math.max(...all), `${posture}, ${part}: ${JSON.stringify(seen)}`);
    }
  }
});

test('Models and sounds are in their folders', () => {
  const FOLDERS = [[/\.(glb|gltf|blend|fbx|obj)$/i, /^art\/(modelos|models)\//], [/\.(mp3|wav|ogg|m4a|flac)$/i, /^art\/(audio|menu)\//]];
  const all = files();
  assert(all.includes('art/modelos/luz.glb'));
  const lost = all.filter((file) => FOLDERS.some(([kind, folder]) => kind.test(file) && !folder.test(file)));
  assert.deepEqual(lost, []);
});
