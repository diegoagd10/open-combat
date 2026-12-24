import { subtract, type Box, type Rect } from './geometry';

type Side = 'N' | 'S' | 'W' | 'E';
type Opening = readonly [side: Side, from: number, to: number, bottom: number, top: number];
type Style = Partial<Pick<Box, 'solid' | 'roof' | 'outlined'>>;

const WHITE = 0.95;
const LIGHT = 0.8;
const MIDDLE = 0.64;
const DARK = 0.42;
const BLACK = 0.2;

const WIDTH = 140;
const DEPTH = 120;
const GROUND = 0.15;
const UPPER_FLOOR = 4.15;
const SLAB = 0.3;
const RISE = 0.3;
const PIT_FLOOR = -1.35;
const TUNNEL_FLOOR = -3.75;
const TUNNEL_CEILING = -0.4;

const PIT: Rect = [109.5, 7.5, 136.5, 36.5];
const WEST_METRO: Rect = [43, 85, 48, 88];
const EAST_METRO: Rect = [90, 46.6, 95, 49.6];
const GROUND_HOLES = [PIT, WEST_METRO, EAST_METRO];

export const SPAWN = { x: 70, y: GROUND, z: 113 };
export const MAP_SIZE = { width: WIDTH, depth: DEPTH };

export const ZONES: readonly { name: string; area: Rect; underground?: boolean }[] = [
  { name: 'Túnel del Metro', area: [43, 45, 95, 90], underground: true },
  { name: 'Catedral', area: [47, 9, 85, 38] },
  { name: 'Atrio de la Catedral', area: [40, 4, 104, 41] },
  { name: 'Ruinas del Templo', area: [108, 6, 138, 38] },
  { name: 'Tiendas de los Portales', area: [17, 46, 27, 64] },
  { name: 'Tiendas de los Portales', area: [17, 72, 27, 94] },
  { name: 'Pasillo de los Portales', area: [27, 46, 32, 64] },
  { name: 'Pasillo de los Portales', area: [27, 72, 32, 94] },
  { name: 'Carpa', area: [46, 71.5, 61, 82.5] },
  { name: 'Tianguis', area: [44, 48, 64.5, 63] },
  { name: 'Escenario', area: [80, 51, 97, 63] },
  { name: 'Asta bandera', area: [64, 61, 77, 74] },
  { name: 'Ofrenda', area: [81, 74, 95, 86] },
  { name: 'Plaza', area: [41, 45, 100, 90] },
  { name: 'Patio del Palacio', area: [119, 66, 133, 86] },
  { name: 'Palacio', area: [108.6, 60, 135, 92] },
  { name: 'Ayuntamiento', area: [40, 100, 64, 120] },
  { name: 'Avenida sur', area: [64, 90, 76, 120] },
  { name: 'Calle norte', area: [0, 38, 140, 46] },
];

export function buildZocalo(): Box[] {
  const boxes: Box[] = [];

  function block([x0, z0, x1, z1]: Rect, y0: number, y1: number, shade: number, style: Style = {}) {
    boxes.push({
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2,
      z: (z0 + z1) / 2,
      width: x1 - x0,
      height: y1 - y0,
      depth: z1 - z0,
      yaw: 0,
      shade,
      solid: true,
      roof: false,
      outlined: true,
      ...style,
    });
  }

  function slab(area: Rect, holes: readonly Rect[], y0: number, y1: number, shade: number, style?: Style) {
    for (const piece of subtract(area, holes)) block(piece, y0, y1, shade, style);
  }

  function walls(
    [x0, z0, x1, z1]: Rect,
    thickness: number,
    y0: number,
    y1: number,
    shade: number,
    openings: readonly Opening[],
  ) {
    for (const side of ['N', 'S', 'W', 'E'] as const) {
      const horizontal = side === 'N' || side === 'S';
      const face: Rect = horizontal ? [x0, y0, x1, y1] : [z0 + thickness, y0, z1 - thickness, y1];
      const holes = openings
        .filter(([openingSide]) => openingSide === side)
        .map(([, from, to, low, high]): Rect => [from, low, to, high]);
      for (const [from, low, to, high] of subtract(face, holes)) {
        const footprint: Record<Side, Rect> = {
          N: [from, z0, to, z0 + thickness],
          S: [from, z1 - thickness, to, z1],
          W: [x0, from, x0 + thickness, to],
          E: [x1 - thickness, from, x1, to],
        };
        block(footprint[side], low, high, shade);
      }
    }
  }

  function stairs(
    axis: 'x' | 'z',
    start: number,
    end: number,
    across: readonly [number, number],
    base: number,
    height: number,
    count: number,
    shade = MIDDLE,
  ) {
    const run = (end - start) / count;
    for (let i = 0; i < count; i++) {
      const from = Math.min(start + run * i, start + run * (i + 1));
      const to = Math.max(start + run * i, start + run * (i + 1));
      const top = base + (height / count) * (i + 1);
      const footprint: Rect =
        axis === 'x' ? [from, across[0], to, across[1]] : [across[0], from, across[1], to];
      block(footprint, base - 0.05, top, shade);
    }
  }

  function facadeWindows([x0, z0, x1, z1]: Rect, firstRow: number, height: number, sides: string, roof = false) {
    const size = 1.3;
    const relief = 0.06;
    for (const side of sides) {
      const horizontal = side === 'N' || side === 'S';
      const [from, to] = horizontal ? [x0, x1] : [z0, z1];
      const count = Math.floor((to - from) / 3.6);
      const spacing = (to - from) / count;
      for (let y = firstRow; y + 2.4 < height; y += 3) {
        for (let i = 0; i < count; i++) {
          const a = from + spacing * (i + 0.5) - size / 2;
          const b = a + size;
          const footprint: Rect =
            side === 'N' ? [a, z0 - relief, b, z0]
            : side === 'S' ? [a, z1, b, z1 + relief]
            : side === 'W' ? [x0 - relief, a, x0, b]
            : [x1, a, x1 + relief, b];
          block(footprint, y, y + 1.8, DARK, { solid: false, roof });
        }
      }
    }
  }

  function closedBuilding(area: Rect, height: number, shade: number, sides: string, courtyard?: Rect) {
    slab(area, courtyard ? [courtyard] : [], 0, height, shade);
    if (courtyard) block(courtyard, 0, height / 2, DARK);
    facadeWindows(area, 1.6, height, sides);
  }

  function tree(x: number, z: number, base = GROUND) {
    block([x - 0.2, z - 0.2, x + 0.2, z + 0.2], base, base + 2.2, DARK);
    block([x - 1.1, z - 1.1, x + 1.1, z + 1.1], base + 2.2, base + 4, MIDDLE);
    block([x - 0.7, z - 0.7, x + 0.7, z + 0.7], base + 4, base + 4.8, MIDDLE);
  }

  function crate(x: number, z: number) {
    block([x, z, x + 1.4, z + 1.4], GROUND, GROUND + 1.4, DARK);
  }

  function planter([x0, z0, x1, z1]: Rect, hedge: boolean) {
    block([x0, z0, x1, z1], GROUND, GROUND + 0.8, LIGHT);
    block([x0 + 0.25, z0 + 0.25, x1 - 0.25, z1 - 0.25], GROUND + 0.8, GROUND + (hedge ? 2.5 : 1.1), MIDDLE);
  }

  function vehicle(x: number, z: number, width: number, depth: number, base = 0) {
    const long = width > depth;
    const length = Math.max(width, depth);
    const along = (from: number, to: number, inset: number): Rect =>
      long
        ? [x + length * from, z + inset, x + length * to, z + depth - inset]
        : [x + inset, z + length * from, x + width - inset, z + length * to];
    for (const [from, to] of [[0.12, 0.26], [0.74, 0.88]]) {
      block(along(from, to, -0.05), base, base + 0.7, BLACK);
    }
    if (length > 6) {
      block(along(0, 0.22, 0.1), base + 0.35, base + 2.2, DARK);
      block(along(0.24, 1, 0), base + 0.35, base + 3, LIGHT);
      return;
    }
    block(along(0, 1, 0), base + 0.3, base + 0.95, LIGHT);
    block(along(0.24, 0.82, 0.15), base + 0.95, base + 1.5, DARK);
  }

  function barricade(area: Rect) {
    block(area, 0, 1.1, WHITE);
    block(area, 1.1, 1.3, BLACK);
  }

  function ground() {
    slab([0, 0, WIDTH, DEPTH], GROUND_HOLES, TUNNEL_CEILING, 0, 0.5, { outlined: false });
    const sidewalks: Rect[] = [
      [4, 6, 36, 38], [4, 44, 34, 66], [4, 70, 34, 96], [4, 100, 34, 120], [38, 98, 66, 120],
      [74, 98, 102, 120], [106, 46, 140, 106], [106, 109, 140, 120], [104, 4, 140, 40], [40, 4, 104, 41],
    ];
    for (const area of sidewalks) slab(area, GROUND_HOLES, 0, GROUND, 0.7, { outlined: false });
    slab([41, 45, 100, 90], GROUND_HOLES, 0, GROUND, 0.82, { outlined: false });
    const limits: Rect[] = [
      [-1, -1, WIDTH + 1, 0], [-1, DEPTH, WIDTH + 1, DEPTH + 1], [-1, 0, 0, DEPTH], [WIDTH, 0, WIDTH + 1, DEPTH],
    ];
    for (const area of limits) block(area, -0.4, 5, MIDDLE);
    const closures: Rect[] = [
      [34.6, 2, 41.6, 3.2], [1, 38.5, 2.2, 43.5], [1, 66.3, 2.2, 69.7], [1, 96.3, 2.2, 99.7],
      [34.5, 117.5, 37.5, 118.7], [66.5, 117.5, 73.5, 118.7], [102.5, 117.5, 105.5, 118.7],
      [138, 40.5, 139.2, 45.5], [138, 106.3, 139.2, 108.8],
    ];
    closures.forEach(barricade);
  }

  function closedBlocks() {
    closedBuilding([6, 8, 34, 36], 11, MIDDLE, 'NSWE', [15, 16, 25, 27]);
    closedBuilding([6, 102, 32, 120], 10, MIDDLE, 'NWE');
    closedBuilding([76, 100, 100, 120], 11, MIDDLE, 'NWE', [82, 107, 94, 117]);
    closedBuilding([110, 111, 140, 120], 9, MIDDLE, 'NW');
  }

  function portales(z0: number, z1: number, openings: readonly Opening[]) {
    const height = 9.6;
    const ceiling = GROUND + 4;
    closedBuilding([6, z0, 17, z1], height, MIDDLE, 'NSW');
    walls([17, z0, 27, z1], 1, 0, ceiling, LIGHT, openings);
    block([17, z0, 32, z1], ceiling, height, MIDDLE, { roof: true });
    block([17, z0 - 0.15, 32.2, z1 + 0.15], ceiling, ceiling + 0.35, WHITE, { roof: true });
    block([6, z0 - 0.2, 32.3, z1 + 0.2], height, height + 0.4, WHITE, { roof: true });
    facadeWindows([17, z0, 32, z1], 4.9, height + 0.8, 'E', true);

    const columns: number[] = [];
    for (let z = z0 + 0.4; z < z1 - 0.8; z += 3.05) columns.push(z);
    for (const [i, z] of columns.entries()) {
      block([31, z, 32, z + 1], 0, ceiling, WHITE);
      block([30.9, z - 0.1, 32.1, z + 1.1], 0, GROUND + 0.3, LIGHT);
      if (i === columns.length - 1) continue;
      const next = z + 3.05;
      block([31, z + 1, 32, next], ceiling - 0.45, ceiling, WHITE);
      for (const [reach, low, high] of [[0.55, 0.8, 0.45], [0.25, 1.2, 0.8]]) {
        block([31, z + 1, 32, z + 1 + reach], ceiling - low, ceiling - high, WHITE);
        block([31, next - reach, 32, next], ceiling - low, ceiling - high, WHITE);
      }
    }
  }

  function west() {
    const door = GROUND + 2.8;
    portales(46, 64, [
      ['E', 49, 51.5, 0, door], ['E', 58.5, 61, 0, door], ['S', 20, 23, 0, door],
      ['E', 53, 57, GROUND + 1, door],
    ]);
    portales(72, 94, [
      ['E', 75, 77.5, 0, door], ['E', 87, 89.5, 0, door], ['N', 20, 23, 0, door], ['S', 20, 23, 0, door],
      ['E', 79, 82, GROUND + 1, door], ['E', 83.5, 86, GROUND + 1, door],
    ]);
    for (const z of [53.5, 81]) block([20, z, 24, z + 1.1], GROUND, GROUND + 1.1, DARK);
    block([17.8, 82.6, 22, 83.3], 0, GROUND + 4, LIGHT);
    for (const [x, z] of [[19, 48], [24.3, 55.6], [19, 90.5], [24.2, 83.5], [18.6, 76]]) crate(x, z);
  }

  function ayuntamiento() {
    const height = 8.4;
    const patio: Rect = [46, 108, 58, 117];
    const stairwell: Rect = [43, 102.6, 47.5, 104.6];
    const interior: Rect = [41, 101, 63, 119];
    const door = GROUND + 3;
    const sill = UPPER_FLOOR + 0.9;
    const lintel = UPPER_FLOOR + 2.6;
    walls([40, 100, 64, 120], 1, 0, height, LIGHT, [
      ['N', 50, 54, 0, door], ['E', 108, 111, 0, door], ['W', 108, 111, 0, door],
      ['N', 42, 44.5, sill, lintel], ['N', 46.5, 49, sill, lintel], ['N', 55, 57.5, sill, lintel],
      ['N', 59.5, 62, sill, lintel], ['W', 102, 105, sill, lintel], ['E', 102, 105, sill, lintel],
    ]);
    slab(interior, [patio, stairwell], UPPER_FLOOR - SLAB, UPPER_FLOOR, LIGHT, { roof: true });
    slab([40, 100, 64, 120], [patio], height, height + SLAB, MIDDLE, { roof: true });
    stairs('x', 47, 43, [102.6, 104.6], GROUND, UPPER_FLOOR - GROUND, 14);
    block([43, 104.6, 47.5, 104.75], UPPER_FLOOR, UPPER_FLOOR + 1, DARK, { roof: true });
    block([43, 102.45, 47.5, 102.6], UPPER_FLOOR, UPPER_FLOOR + 1, DARK, { roof: true });
    block([47.5, 102.45, 47.65, 104.75], UPPER_FLOOR, UPPER_FLOOR + 1, DARK, { roof: true });
    slab([45.85, 107.85, 58.15, 117.15], [patio], UPPER_FLOOR, UPPER_FLOOR + 1, DARK, { roof: true });
    for (const x of [46, 49, 52, 55, 58]) {
      for (const z of [108, 117]) block([x - 0.4, z - 0.4, x + 0.4, z + 0.4], 0, height, WHITE);
    }
    planter([50, 111, 54, 114], false);
  }

  function cathedral() {
    const height = 13;
    const westTower: Rect = [47.2, 30.5, 55.2, 38];
    const eastTower: Rect = [76.8, 30.5, 84.8, 38];
    const door = GROUND + 3.4;
    walls([48, 9, 84, 36], 1.3, 0, height, LIGHT, [
      ['S', 48, 55.2, 0, height], ['S', 76.8, 84, 0, height],
      ['W', 30.5, 36, 0, height], ['E', 30.5, 36, 0, height],
      ['S', 57, 59.5, 0, door], ['S', 64, 68, 0, GROUND + 5], ['S', 72.5, 75, 0, door],
      ['W', 21, 24, 0, door], ['E', 26, 29, 0, door],
      ['S', 64.5, 67.5, 7, 10.5],
      ...(['W', 'E'] as const).flatMap((side) =>
        [12, 17, 22, 26.5].map((z): Opening => [side, z, z + 2, 7, 11]),
      ),
    ]);
    slab([48, 9, 84, 36], [westTower, eastTower], height, height + 0.4, MIDDLE, { roof: true });
    block([61.6, 16.4, 70.8, 25.6], height + 0.4, height + 3, LIGHT, { roof: true });
    block([62.8, 17.6, 69.6, 24.4], height + 3, height + 5, WHITE, { roof: true });
    block([64.6, 19.4, 67.8, 22.6], height + 5, height + 6.6, LIGHT, { roof: true });
    for (const x of [56.5, 61.5, 69.5, 74.5]) {
      for (const z of [15, 20, 25, 30]) block([x, z, x + 1.4, z + 1.4], 0, height, WHITE);
    }
    block([62, 10.8, 70, 13], GROUND, GROUND + 1.3, WHITE);
    block([63.5, 10.4, 68.5, 10.8], GROUND, GROUND + 6, MIDDLE);
    block([64, 13, 68, 36], GROUND, GROUND + 0.02, DARK, { solid: false });
    for (const z of [18, 22.5, 27]) {
      for (const x of [52, 78]) block([x, z, x + 3, z + 0.9], GROUND, GROUND + 1, DARK);
    }

    const towerHeight = 20;
    const lookout = GROUND + 6;
    const sill = lookout + 0.9;
    const head = lookout + 2.9;
    walls(westTower, 0.8, 0, towerHeight, WHITE, [
      ['E', 31.5, 33, 0, GROUND + 2.6],
      ['S', 50, 54, sill, head], ['W', 34, 37, sill, head], ['E', 36.2, 37, sill, head],
    ]);
    stairs('x', 52.6, 49.6, [31.3, 32.7], GROUND, 3, 10);
    block([48, 31.3, 49.6, 32.7], 0, GROUND + 3, MIDDLE);
    stairs('z', 32.7, 35.7, [48, 49.6], GROUND + 3, 3, 10);
    block([48, 35.7, 49.6, 37.2], lookout - SLAB, lookout, MIDDLE);
    block([49.6, 33.2, 54.4, 37.2], lookout - SLAB, lookout, MIDDLE);
    block([49.6, 33.2, 54.4, 33.35], lookout, lookout + 1, DARK);
    block([49.6, 33.35, 49.75, 35.7], lookout, lookout + 1, DARK);
    block([47.2, 30.5, 55.2, 38], towerHeight, towerHeight + 0.4, LIGHT, { roof: true });
    block([49, 32.05, 53.4, 36.45], towerHeight + 0.4, towerHeight + 3, WHITE, { roof: true });
    block(eastTower, 0, towerHeight + 0.4, WHITE);
    block([78.6, 32.05, 83, 36.45], towerHeight + 0.4, towerHeight + 3, WHITE);

    closedBuilding([85, 18, 98, 36], 8, MIDDLE, 'NSE');
    block([88.5, 24, 94.5, 30], 8, 10.5, LIGHT);
    block([90, 25.5, 93, 28.5], 10.5, 12, WHITE);
    for (const x of [44, 100]) for (const z of [12, 20, 28]) tree(x, z);
    for (const [x0, x1] of [[42, 56.5], [60.5, 63], [69, 75], [79, 102]]) {
      block([x0, 40.15, x1, 40.45], GROUND, GROUND + 1.2, DARK);
    }
  }

  function ruins() {
    walls([108, 6, 138, 38], 0.7, 0, 2.4, MIDDLE, [['W', 18, 22, 0, 2.4], ['S', 123, 128, 0, 2.4]]);
    slab([109, 7, 137, 37], [PIT], PIT_FLOOR - SLAB, -0.3, DARK);
    block([109, 7, 137, 37], PIT_FLOOR - SLAB, PIT_FLOOR, 0.6);
    block([109.4, 18.4, 117, 21.4], GROUND - 0.2, GROUND, DARK);
    stairs('z', 34.5, 36.5, [123, 128], PIT_FLOOR, 1.5, 5);
    const tiers: [Rect, number, number][] = [
      [[117, 10, 135, 30], 0.15, LIGHT],
      [[119, 12, 133.5, 28], 1.65, 0.72],
      [[121, 14, 132, 26], 3.15, LIGHT],
    ];
    for (const [area, top, shade] of tiers) block(area, PIT_FLOOR, top, shade);
    stairs('x', 115, 121, [14.8, 18.2], PIT_FLOOR, 4.5, 15, WHITE);
    stairs('x', 115, 121, [21.6, 25.2], PIT_FLOOR, 4.5, 15, WHITE);
    for (const area of [[124, 14.5, 131, 19], [124, 21, 131, 25.5]] as Rect[]) {
      const [x0, z0, x1, z1] = area;
      block(area, 3.15, 6.2, MIDDLE);
      block([x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2], 6.2, 6.7, WHITE);
    }
    for (const area of [[111, 9, 114, 12], [111, 27, 115, 30], [119, 32, 122.8, 34.4], [128.4, 32.4, 134, 34]] as Rect[]) {
      block(area, PIT_FLOOR, PIT_FLOOR + 1.3, MIDDLE);
    }
  }

  function palace() {
    const height = 9;
    const patio: Rect = [119, 66, 133, 86];
    const door = GROUND + 3;
    closedBuilding([110, 48, 140, 60], height, MIDDLE, 'NW');
    closedBuilding([110, 92, 140, 104], height, MIDDLE, 'SW');
    block([135, 60, 140, 92], 0, height, MIDDLE);
    walls([110, 60, 136.2, 92], 1.2, 0, height, LIGHT, [
      ['N', 110, 136.2, 0, height], ['S', 110, 136.2, 0, height], ['E', 60, 92, 0, height],
      ['W', 64, 66.5, 0, door], ['W', 74, 78, 0, door + 0.4], ['W', 85, 87.5, 0, door],
      ['W', 74.5, 77.5, UPPER_FLOOR, UPPER_FLOOR + 2.7],
      ['W', 68, 70.5, UPPER_FLOOR + 0.9, UPPER_FLOOR + 2.7],
      ['W', 81, 83.5, UPPER_FLOOR + 0.9, UPPER_FLOOR + 2.7],
    ]);
    for (const z of [60, 90.8]) block([110, z, 111.2, z + 1.2], 0, height, LIGHT);
    slab([110, 60, 135, 92], [patio], height, height + SLAB, MIDDLE, { roof: true });
    block([111.2, 60, 119, 92], UPPER_FLOOR - SLAB, UPPER_FLOOR, LIGHT, { roof: true });
    block([118.85, 62, 119, 92], UPPER_FLOOR, UPPER_FLOOR + 1, DARK, { roof: true });
    stairs('x', 125, 119, [60, 62], GROUND, UPPER_FLOOR - GROUND, 14);

    block([108.6, 72.5, 110, 79.5], UPPER_FLOOR - SLAB, UPPER_FLOOR, WHITE);
    slab([108.6, 72.5, 110, 79.5], [[108.75, 72.65, 110, 79.35]], UPPER_FLOOR, UPPER_FLOOR + 1, DARK);

    for (const x of [119, 122.5, 126, 129.5, 133]) {
      for (const z of [66, 86]) block([x - 0.4, z - 0.4, x + 0.4, z + 0.4], 0, height, WHITE);
    }
    for (const z of [70, 74, 78, 82]) {
      for (const x of [119, 133]) block([x - 0.4, z - 0.4, x + 0.4, z + 0.4], 0, height, WHITE);
    }
    block([123, 73, 129, 79], GROUND, GROUND + 0.8, WHITE);
    block([125.2, 75.2, 126.8, 76.8], GROUND + 0.8, GROUND + 2.6, LIGHT);
    for (const x of [121.8, 130.2]) for (const z of [69.4, 82.6]) tree(x, z);
    for (const z of [61.5, 89]) block([113.5, z, 117.5, z + 1.5], GROUND, GROUND + 1, DARK);
    crate(115, 69);
    crate(115, 82);
    for (const z of [48, 55, 62, 81, 88]) tree(107.6, z);
  }

  function stall(x: number, z: number) {
    const x1 = x + 3.7;
    const z1 = z + 2.8;
    block([x + 0.3, z + 0.7, x1 - 0.3, z1 - 0.3], GROUND, GROUND + 1.1, MIDDLE);
    block([x + 0.1, z + 0.1, x1 - 0.1, z + 0.2], GROUND, GROUND + 2.4, LIGHT);
    for (const px of [x + 0.1, x1 - 0.2]) block([px, z1 - 0.2, px + 0.1, z1 - 0.1], GROUND, GROUND + 2.4, BLACK);
    block([x, z, x1, z1], GROUND + 2.4, GROUND + 2.6, WHITE);
    block([x + 0.7, z + 0.6, x1 - 0.7, z1 - 0.6], GROUND + 2.6, GROUND + 3, WHITE);
  }

  function plaza() {
    for (const x of [45, 48.9, 55.4, 59.3]) stall(x, 49);
    for (const x of [45, 51.2, 55.1, 59]) stall(x, 54.3);
    for (const x of [47, 50.9, 54.8, 60.4]) stall(x, 59.6);

    const stage = GROUND + 1.2;
    block([81, 52, 96, 60.5], 0, stage, MIDDLE);
    block([81, 52, 96, 53.2], stage, 5.4, BLACK);
    block([81, 53.2, 82.6, 55.4], stage, 5.4, BLACK);
    block([94.4, 53.2, 96, 55.4], stage, 5.4, BLACK);
    block([81, 52, 96, 58.5], 5.4, 5.8, DARK, { roof: true });
    for (const x of [81.2, 95.4]) block([x, 58, x + 0.4, 58.4], stage, 5.4, BLACK);
    stairs('z', 62.1, 60.5, [86, 91], GROUND, 1.2, 4, LIGHT);
    for (const x of [80.6, 94.2]) block([x, 60.8, x + 2.2, 62.8], GROUND, GROUND + 3.2, BLACK);

    const flap = GROUND + 2.4;
    walls([46, 71.5, 61, 82.5], 0.8, 0, GROUND + 3, WHITE, [
      ['N', 51.5, 55, 0, flap], ['S', 55.5, 58.5, 0, flap], ['E', 75.5, 78.5, 0, flap], ['W', 75.5, 78.5, 0, flap],
    ]);
    block([45.8, 71.3, 61.2, 82.7], GROUND + 3, GROUND + 3.3, LIGHT, { roof: true });
    block([48.5, 73.5, 58.5, 80.5], GROUND + 3.3, GROUND + 4.1, WHITE, { roof: true });
    for (const area of [[48.2, 74, 51, 75.2], [55.4, 74, 59, 75.2], [50.2, 78.8, 54.4, 80]] as Rect[]) {
      block(area, GROUND, GROUND + 1.2, DARK);
    }
    block([56.4, 77.2, 57.6, 79.6], GROUND, GROUND + 1.9, DARK);

    block([82, 75, 94, 85], GROUND, GROUND + 1.6, MIDDLE);
    block([83.6, 76.3, 92.4, 83.7], GROUND + 1.6, GROUND + 2.9, LIGHT);
    block([85.1, 77.5, 90.9, 82.5], GROUND + 2.9, GROUND + 4.1, MIDDLE);
    block([86.8, 78.8, 89.2, 81.2], GROUND + 4.1, GROUND + 6.2, WHITE);
    for (const x of [87.1, 88.3]) block([x, 81.2, x + 0.6, 81.26], GROUND + 5, GROUND + 5.6, BLACK, { solid: false });
    block([87.5, 81.2, 88.5, 81.26], GROUND + 4.4, GROUND + 4.6, BLACK, { solid: false });

    block([64.5, 61.5, 76.5, 73.5], 0, GROUND + 0.6, MIDDLE);
    block([66, 63, 75, 72], 0, GROUND + 1.8, LIGHT);
    block([64.1, 65.8, 64.5, 69.2], 0, GROUND + RISE, WHITE);
    block([76.5, 65.8, 76.9, 69.2], 0, GROUND + RISE, WHITE);
    stairs('x', 64.8, 66, [65.8, 69.2], GROUND + 0.6, 0.9, 3, WHITE);
    stairs('x', 76.2, 75, [65.8, 69.2], GROUND + 0.6, 0.9, 3, WHITE);
    block([70.25, 67.25, 70.75, 67.75], GROUND + 1.8, 24, WHITE);
    for (const [i, shade] of [DARK, WHITE, BLACK].entries()) {
      const x = 70.75 + i * 2.8;
      const wave = [0, 0.25, 0.05][i];
      block([x, 67.4 + wave, x + 2.8, 67.55 + wave], 18.6 - i * 0.2, 23.6 - i * 0.2, shade, { solid: false });
    }

    vehicle(70, 50, 8, 2.7, GROUND);
    vehicle(62.3, 79.6, 8, 2.7, GROUND);
    planter([52, 65.4, 59, 67.8], true);
    planter([82.5, 67.4, 89.5, 69.8], true);
    for (const area of [[44, 65.5, 45.6, 70.5], [95.5, 68, 97.1, 73], [71, 85.6, 76, 87.2]] as Rect[]) planter(area, false);
    for (const [x, z] of [[63.2, 57], [79, 64.5], [78.2, 83], [63.4, 75.6], [94.5, 64.8], [66, 86]]) crate(x, z);
  }

  function streets() {
    const vehicles = [
      [36, 50, 2.4, 8], [38.5, 76, 2, 4.4], [34.8, 85, 2, 4.4], [101, 58, 2.4, 8], [101, 74, 2, 4.4],
      [101, 85, 2, 4.4], [56, 92, 4.4, 2], [80, 91, 8, 2.4], [51, 91, 4.4, 2], [66.6, 106, 2, 4.4],
      [72, 105.5, 2, 4.4], [9, 40, 4.4, 2], [109.5, 43.7, 4.4, 2], [22.6, 65.6, 4.4, 2],
    ];
    for (const [x, z, width, depth] of vehicles) vehicle(x, z, width, depth);
  }

  function metroEntrance([x0, z0, x1, z1]: Rect, entrance: 'W' | 'E') {
    const parapet = GROUND + 1.1;
    block([x0, z0 - 0.35, x1, z0 + 0.05], TUNNEL_FLOOR, parapet, LIGHT);
    block([x0, z1 - 0.05, x1, z1 + 0.35], TUNNEL_FLOOR, parapet, LIGHT);
    const [bottom, top] = entrance === 'W' ? [x1, x0] : [x0, x1];
    const far: Rect = entrance === 'W' ? [x1 - 0.05, z0 - 0.35, x1 + 0.3, z1 + 0.35] : [x0 - 0.3, z0 - 0.35, x0 + 0.05, z1 + 0.35];
    block(far, TUNNEL_CEILING, parapet, LIGHT);
    stairs('x', bottom, top, [z0 + 0.05, z1 - 0.05], TUNNEL_FLOOR, GROUND - TUNNEL_FLOOR, 13);
  }

  function tunnel() {
    const low = TUNNEL_FLOOR;
    const high = TUNNEL_CEILING;
    const southDoor = 61.9;
    const northDoor = 80.1;
    const southCut = 83.1;
    const northCut = 51.5;
    const angle = Math.atan2(southCut - northCut, northDoor - southDoor);
    const doorHalf = 1.5 / Math.sin(angle);
    const wallOffset = 1.7 / Math.sin(angle);

    block([42, 45, 96, 90], low - SLAB, low, 0.6);
    metroEntrance(WEST_METRO, 'W');
    metroEntrance(EAST_METRO, 'E');
    walls([55.2, 82.7, 65.8, 89.8], 0.8, low, high, LIGHT, [
      ['W', 85, 88, low, high], ['N', southDoor - doorHalf, southDoor + doorHalf, low, high],
    ]);
    walls([76.2, 45.3, 84.8, 51.9], 0.8, low, high, LIGHT, [
      ['E', 46.6, 49.6, low, high], ['S', northDoor - doorHalf, northDoor + doorHalf, low, high],
    ]);
    for (const z of [84.6, 88]) block([48, z, 55.2, z + 0.4], low, high, LIGHT);
    for (const z of [46.2, 49.6]) block([84.8, z, 90, z + 0.4], low, high, LIGHT);
    for (const offset of [-wallOffset, wallOffset]) {
      boxes.push({
        x: (southDoor + northDoor) / 2 + offset,
        y: (low + high) / 2,
        z: (southCut + northCut) / 2,
        width: Math.hypot(northDoor - southDoor, southCut - northCut),
        height: high - low,
        depth: 0.4,
        yaw: angle,
        shade: LIGHT,
        solid: true,
        roof: false,
        outlined: true,
      });
    }
  }

  ground();
  closedBlocks();
  west();
  ayuntamiento();
  cathedral();
  ruins();
  palace();
  plaza();
  streets();
  tunnel();
  return boxes;
}
