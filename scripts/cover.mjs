// Reads from the vehicle models what stops a bullet, and writes the table of src/partida/cover.ts: node scripts/cover.mjs
// It cuts the side view of each vehicle in squares of 25 cm, keeps those with something drawn and joins the equal ones.
import { readFileSync, writeFileSync } from 'node:fs';
import { Drawn } from '../tests/drawn.mjs';

const CELL = 0.25;
const NAMES = ['auto', 'taxi', 'camion-caja', 'camion-lona'];

async function shapes() {
  const drawn = await Drawn.build({ vehicles: NAMES.map((name) => ({ name, x: 0, y: 0, z: 0, yaw: 0 })), props: [], kits: { plaza: [], calle: [], luces: [] } });
  return Object.fromEntries(NAMES.map((name) => {
    const { tree } = drawn.items.find((item) => item.name === name);
    const [columns, rows] = [40, 16];
    // Half the width at each square, or zero if one can see through it.
    const half = Array.from({ length: rows }, (_, j) => Array.from({ length: columns }, (_, i) => {
      const widths = [];
      for (const a of [0.2, 0.5, 0.8]) for (const b of [0.2, 0.5, 0.8]) {
        const [x, y] = [(i - columns / 2 + a) * CELL, (j + b) * CELL];
        const found = [-1, 1].map((side) => 5 - tree.ray([x, y, side * 5], [1e-9, 1e-9, -side], 5));
        widths.push(Math.max(...found) > 0 ? Math.max(...found) : 0);
      }
      widths.sort((a, b) => a - b);
      return widths[4] > 0.15 ? Math.min(1.45, widths[5]) : 0;
    }));
    // The mirrors, thin and further out than the rest of their column, do not count.
    for (let i = 0; i < columns; i++) {
      const column = half.map((row) => row[i]).filter(Boolean).sort((a, b) => a - b);
      const limit = column[Math.floor(column.length / 2)] + 0.1;
      for (const row of half) row[i] = Math.min(row[i], limit || 0);
    }
    const boxes = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
      if (!half[j][i]) continue;
      const fits = (x, y) => half[y]?.[x] && Math.abs(half[y][x] - half[j][i]) < 0.3;
      let best = [0, 1, 1];
      let wide = columns;
      for (let high = 1; fits(i, j + high - 1); high++) {
        let long = 0;
        while (long < wide && fits(i + long, j + high - 1)) long++;
        wide = long;
        if (long * high > best[0]) best = [long * high, long, high];
      }
      const [, long, high] = best;
      let most = 0;
      let sum = 0;
      for (let y = j; y < j + high; y++) for (let x = i; x < i + long; x++) {
        most = Math.max(most, half[y][x]);
        sum += half[y][x];
        half[y][x] = 0;
      }
      const width = (most + sum / (long * high)) / 2;
      boxes.push([(i - columns / 2) * CELL, (i + long - columns / 2) * CELL, j * CELL, (j + high) * CELL, Math.round(width * 100) / 100]);
    }
    return [name, boxes];
  }));
}

const FILE = 'src/partida/cover.ts';
const lines = Object.entries(await shapes()).flatMap(([name, list]) => [
  `  ${name.includes('-') ? `'${name}'` : name}: [`,
  ...Array.from({ length: Math.ceil(list.length / 5) }, (_, i) => `    ${list.slice(i * 5, i * 5 + 5).map((slice) => `[${slice.join(', ')}]`).join(', ')},`),
  '  ],',
]);
const code = readFileSync(FILE, 'utf8');
const [start, end] = ['= {\n', '\n};'].map((mark) => code.indexOf(mark));
writeFileSync(FILE, `${code.slice(0, start + 4)}${lines.join('\n')}${code.slice(end)}`);
