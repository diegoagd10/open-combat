import {
  BLACK, DARK, DECK, EAVES, GROUND, LIGHT, MIDDLE, UPPER, WHITE, createBuilder, type Exit, type Opening, type Span,
} from './builder';
import type { Box, KitName, Rect } from './geometry';
import { FOOTPRINTS, type BuildingName, type Fixture, type Placement } from './modelos';

const WIDTH = 200;
const DEPTH = 170;
const PIT_FLOOR = -1.35;
const TUNNEL_FLOOR = -3.75;
const TUNNEL_CEILING = -0.4;

const RUINS_ORIGIN = [50, -4] as const;
const PIT: Rect = [109.5, 7.5, 136.5, 36.5];
const WEST_METRO: Rect = [54, 126, 59, 129];
const EAST_METRO: Rect = [122, 58, 127, 61];
const GROUND_HOLES: readonly Rect[] = [
  [PIT[0] + RUINS_ORIGIN[0], PIT[1] + RUINS_ORIGIN[1], PIT[2] + RUINS_ORIGIN[0], PIT[3] + RUINS_ORIGIN[1]],
  WEST_METRO,
  EAST_METRO,
];
const PALACE: Rect = [150, 40, 200, 160];
const PLAZA: Rect = [52, 56, 134, 130];

export const SPAWN = { x: 96, y: GROUND, z: 163 };
export const MAP_SIZE = { width: WIDTH, depth: DEPTH };

export const ZONES: readonly { name: string; area: Rect; underground?: boolean }[] = [
  { name: 'Metro Tunnel', area: [52, 55, 130, 133], underground: true },
  { name: 'Monte de Piedad', area: [0, 0, 36, 38] },
  { name: 'Portales shops', area: [0, 46, 30, 84] },
  { name: 'Portales shops', area: [0, 92, 30, 130] },
  { name: 'Portales walkway', area: [30, 46, 36, 84] },
  { name: 'Portales walkway', area: [30, 92, 36, 130] },
  { name: 'Hotel', area: [0, 138, 36, 170] },
  { name: 'Ayuntamiento', area: [52, 146, 88, 170] },
  { name: 'Edificio gemelo', area: [104, 146, 132, 170] },
  { name: 'Catedral', area: [65, 0, 113, 40] },
  { name: 'Sagrario', area: [114, 8, 130, 38] },
  { name: 'Catedral forecourt', area: [50, 0, 136, 47] },
  { name: 'Ruinas del Templo', area: [158, 2, 188, 34] },
  { name: 'Patio Mariano', area: [166, 54, 186, 72] },
  { name: 'Patio central del Palacio', area: [164, 84, 190, 116] },
  { name: 'Patio de Honor', area: [166, 128, 186, 146] },
  { name: 'Palacio Nacional', area: [148.6, 40, 200, 160] },
  { name: 'Tent', area: [57, 113.5, 72, 124.5] },
  { name: 'Tianguis', area: [54, 59, 82, 84] },
  { name: 'Stage', area: [113, 61, 130, 73] },
  { name: 'Flagpole', area: [86, 86, 100, 100] },
  { name: 'Ofrenda', area: [114, 111, 128, 123] },
  { name: 'Plaza', area: PLAZA },
  { name: 'South Avenue', area: [88, 142, 104, 170] },
];

export interface ZocaloMap {
  boxes: Box[];
  exits: Exit[];
  vehicles: Placement[];
  props: Placement[];
  kits: Record<KitName, Fixture[]>;
  openings: readonly Rect[];
}

export const buildZocalo = (): Box[] => buildMap().boxes;

export function buildMap(): ZocaloMap {
  const {
    boxes, exits, vehicles, props, at, part, prop, block, turnedBlock, slab, walls, partition, steps, facadeWindows, building, bridge,
    tree, crates, furniture, planter, vehicle, kiosk: kioskBoxes, stall: stallBoxes,
  } = createBuilder();

  const kits: ZocaloMap['kits'] = { plaza: [], calle: [], luces: [] };
  let stallIndex = 0;

  function kiosk(x: number, z: number) {
    part('plaza', () => kioskBoxes(x, z));
    const yaw = x < 50 ? Math.PI / 2 : x > 134 ? -Math.PI / 2 : z < 90 ? 0 : Math.PI;
    kits.plaza.push({ name: 'quiosco', x: x + 1.3, z: z + 1.3, yaw, detail: 18 });
  }

  function stall(x: number, z: number) {
    part('plaza', () => stallBoxes(x, z));
    kits.plaza.push({ name: 'puesto' + (stallIndex++ % 3), x: x + 1.85, z: z + 1.4, detail: 16 });
  }

  // The stone rim and the planting have separate footprints. Resizing the
  // foliage independently keeps a 25 cm ledge on every side.
  function streetPlanter(area: Rect, hedge: boolean) {
    planter(area, hedge);
    const [x0, z0, x1, z1] = area;
    const w = Math.max(x1 - x0, z1 - z0);
    const d = Math.min(x1 - x0, z1 - z0);
    const place = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: z1 - z0 > x1 - x0 ? Math.PI / 2 : 0 };
    kits.calle.push(
      { ...place, name: 'jardinera', scale: [w / 4, 1, d / 1.6], detail: 19 },
      { ...place, name: hedge ? 'seto' : 'flores', y: GROUND + 0.8, scale: [(w - 0.5) / 3.5, 1, (d - 0.5) / 1.1], detail: 17 },
    );
  }

  function ground() {
    for (const name of ['asfalto', 'aceras', 'bordillos', 'muros']) kits.calle.push({ name, x: WIDTH / 2, z: DEPTH / 2 });
    const flat = { outlined: false };
    slab([0, 0, WIDTH, DEPTH], GROUND_HOLES, TUNNEL_CEILING, 0, 0.5, flat);
    const sidewalks: Rect[] = [
      [0, 0, 38, 39], [0, 45, 38, 85], [0, 91, 38, 131], [0, 137, 38, 170], [50, 0, 136, 47],
      [50, 144, 90, 170], [102, 144, 134, 170], [148, 0, 200, 35], [146, 39, 200, 170],
    ];
    const covered = Object.values(FOOTPRINTS).flat();
    for (const area of sidewalks) slab(area, [...GROUND_HOLES, ...covered], 0, GROUND, 0.7, flat);
    for (const [name, areas] of Object.entries(FOOTPRINTS)) {
      part(name as BuildingName, () => {
        for (const area of areas) block(area, 0, GROUND, 0.7, flat);
      });
    }
    part('plaza', () => slab(PLAZA, GROUND_HOLES, 0, GROUND, 0.82, flat));
    kits.plaza.push({ name: 'piso', x: 93, z: 93 });
    const limits: Rect[] = [
      [-1, -1, WIDTH + 1, 0], [-1, DEPTH, WIDTH + 1, DEPTH + 1], [-1, 0, 0, DEPTH], [WIDTH, 0, WIDTH + 1, DEPTH],
    ];
    for (const area of limits) block(area, -0.4, EAVES, MIDDLE);
  }

  function monteDePiedad() {
    building({
      area: [0, 0, 36, 38],
      shade: MIDDLE,
      doors: [['S', 8, 11], ['S', 27, 30], ['E', 15, 19]],
      gates: [['E', 20, 23], ['S', 22, 25]],
      windows: 'SE',
      patios: [[12, 12, 25, 26]],
      stairs: [{ axis: 'x', start: 12, end: 6, across: [1.2, 3.4] }],
    });
    partition([1, 28.6, 20, 29], 'lower', [[4, 6.5], [14, 16.5]]);
    partition([25.4, 1, 25.8, 11], 'lower', [[4, 7]]);
    partition([29.65, 26, 30.05, 37], 'upper', [[29, 31.5]]);
    partition([1, 26.6, 12, 27], 'upper', [[4, 6.5]]);
    crates('lower', [[30, 8], [31, 24], [6, 32], [20, 33], [4, 18], [17, 18]]);
    crates('upper', [[31, 12], [18, 30], [5, 20], [28, 4], [17, 5]]);
  }

  function portales(z0: number, gates: readonly Span[]) {
    const z1 = z0 + 38;
    building({
      area: [0, z0, 30, z1],
      upperArea: [0, z0, 36, z1],
      shade: LIGHT,
      doors: [
        ['E', z0 + 4, z0 + 6.5], ['E', z0 + 17, z0 + 20], ['E', z0 + 30, z0 + 32.5],
        ['N', 5, 8], ['N', 20, 23], ['S', 5, 8], ['S', 20, 23],
      ],
      gates,
      windows: 'E',
      stairs: [{ axis: 'z', start: z0 + 22, end: z0 + 16, across: [1.2, 3.4] }],
    });
    partition([11.6, z0 + 1, 12, z1 - 1], 'lower', [[z0 + 6, z0 + 8.5], [z0 + 19, z0 + 21.5], [z0 + 30, z0 + 32.5]]);
    partition([12, z0 + 12.3, 29, z0 + 12.7], 'lower', [[24, 26.5]]);
    partition([12, z0 + 25.3, 29, z0 + 25.7], 'lower', [[15, 17.5]]);
    partition([1, z0 + 11.7, 35, z0 + 12.1], 'upper', [[7, 9.5], [29, 32]]);
    partition([1, z0 + 25.9, 35, z0 + 26.3], 'upper', [[4, 6.5], [18, 20.5]]);
    furniture('lower', 1.1, [[17, z0 + 6, 22, z0 + 7.1], [18, z0 + 18, 19.1, z0 + 23], [20, z0 + 30, 25, z0 + 31.1]]);
    crates('lower', [[26, z0 + 9], [8, z0 + 10], [25, z0 + 22], [7, z0 + 27], [14, z0 + 34]]);
    furniture('upper', 1.1, [[12, z0 + 5, 17, z0 + 6.1], [24, z0 + 18, 25.1, z0 + 22], [26, z0 + 31, 31, z0 + 32.1]]);
    crates('upper', [[31, z0 + 5], [12, z0 + 18], [32, z0 + 21], [10, z0 + 31]]);

    block([30, z0 - 0.15, 36.2, z1 + 0.15], DECK, DECK + 0.35, WHITE, { roof: true });
    block([0, z0 - 0.15, 36.25, z1 + 0.15], EAVES + 0.4, EAVES + 0.8, WHITE, { roof: true });
    const spacing = (38 - 1) / 12;
    for (let i = 0; i <= 12; i++) {
      const z = z0 + spacing * i;
      block([35, z, 36, z + 1], 0, DECK, WHITE);
      block([34.9, Math.max(z0, z - 0.1), 36.1, Math.min(z1, z + 1.1)], 0, GROUND + 0.3, LIGHT);
      if (i === 12) continue;
      const next = z + spacing;
      block([35, z + 1, 36, next], DECK - 0.4, DECK, WHITE);
      for (const [reach, low, high] of [[0.55, 0.75, 0.4], [0.25, 1.1, 0.75]]) {
        block([35, z + 1, 36, z + 1 + reach], DECK - low, DECK - high, WHITE);
        block([35, next - reach, 36, next], DECK - low, DECK - high, WHITE);
      }
    }
  }

  function hotel() {
    building({
      area: [0, 138, 36, 170],
      shade: MIDDLE,
      doors: [['N', 6, 9], ['N', 26, 29], ['E', 149, 152]],
      gates: [['N', 24, 27], ['E', 156, 159]],
      windows: 'NE',
      stairs: [{ axis: 'x', start: 13, end: 7, across: [166.4, 168.8] }],
    });
    partition([1, 153.8, 35, 154.2], 'lower', [[4, 6.5], [22, 25]]);
    partition([17.8, 139, 18.2, 153.8], 'lower', [[145, 147.5]]);
    partition([1, 149.5, 35, 149.9], 'upper', [[8, 10.5], [28, 31]]);
    partition([17.8, 149.9, 18.2, 169], 'upper', [[160, 162.5]]);
    furniture('lower', 1.1, [[24, 146, 29, 147.1], [8, 158, 9.1, 163]]);
    crates('lower', [[10, 144], [30, 158], [20, 163], [14, 150]]);
    crates('upper', [[12, 143], [30, 145], [27, 162], [6, 156], [22, 155]]);
  }

  function ayuntamiento() {
    building({
      area: [52, 146, 88, 170],
      shade: LIGHT,
      doors: [['N', 67.5, 72.5], ['W', 151, 154], ['E', 159, 162]],
      gates: [['W', 156, 159], ['E', 152, 155]],
      windows: 'NEW',
      patios: [[64, 153, 76, 164]],
      stairs: [{ axis: 'x', start: 72, end: 66, across: [166.6, 168.8] }],
    });
    partition([60, 147, 60.4, 169], 'lower', [[149, 151.5], [163, 166]]);
    partition([81.7, 147, 82.1, 169], 'upper', [[148, 150.5], [164, 167]]);
    planter([68, 156.5, 72, 160.5], true);
    crates('lower', [[55, 157], [83, 150], [78, 165], [62, 148.5]]);
    crates('upper', [[56, 150], [84, 162], [61, 160], [70, 149]]);
  }

  function twinBuilding() {
    building({
      area: [104, 146, 132, 170],
      shade: MIDDLE,
      doors: [['N', 115.5, 120.5], ['W', 159, 162], ['E', 159, 162]],
      gates: [['W', 152, 155], ['E', 147.4, 149.9]],
      windows: 'NEW',
      patios: [[112, 154, 124, 163]],
      stairs: [{ axis: 'x', start: 121, end: 115, across: [166.6, 168.8] }],
    });
    partition([126, 151, 126.4, 169], 'lower', [[153, 155.5], [164, 166.5]]);
    partition([108.6, 147, 109, 169], 'upper', [[148, 150.5], [163, 166]]);
    planter([116, 156.5, 120, 160.5], true);
    crates('lower', [[106, 155], [110, 149], [128, 163], [109, 166]]);
    crates('upper', [[127, 154], [105.5, 158], [118, 148.5], [126, 165]]);
  }

  function cathedral() {
    const height = 15;
    const door = GROUND + 3.2;
    const area: Rect = [66, 0, 112, 38];
    const westTower: Rect = [47.2, 30.5, 55.2, 38];
    walls(area, 1.3, 0, height, LIGHT, [
      ['S', 66, 73.2, 0, height], ['S', 104.8, 112, 0, height],
      ['W', 32, 36.7, 0, height], ['E', 32, 36.7, 0, height],
      ['S', 76, 79, 0, door], ['S', 86.5, 91.5, 0, GROUND + 5.5], ['S', 99, 102, 0, door],
      ['W', 11, 14, 0, door], ['E', 3, 6, 0, door],
      ['W', 20, 23, UPPER, UPPER + 2.7], ['E', 20, 23, UPPER, UPPER + 2.7],
      ['S', 87, 91, 8, 12],
      ...(['W', 'E'] as const).flatMap((side) =>
        [4, 10, 16, 22, 27].map((z): Opening => [side, z, z + 2.5, 9, 13]),
      ),
    ]);
    slab(area, [[66, 32, 73.2, 38], [104.8, 32, 112, 38]], height, height + 0.4, MIDDLE, { roof: true });
    block([83, 9, 95, 21], height + 0.4, height + 3.4, LIGHT, { roof: true });
    block([84.5, 10.5, 93.5, 19.5], height + 3.4, height + 6, WHITE, { roof: true });
    block([87, 13, 91, 17], height + 6, height + 8, LIGHT, { roof: true });
    for (const x of [76.8, 82.8, 93.8, 99.8]) {
      for (const z of [7, 13, 19, 25]) block([x, z, x + 1.4, z + 1.4], 0, height, WHITE);
    }
    block([84, 2.6, 94, 4.8], 0, GROUND + 1.3, WHITE);
    block([85, 1.3, 93, 1.7], 0, 8, MIDDLE);
    block([87, 4.8, 91, 38], GROUND, GROUND + 0.02, DARK, { solid: false });
    furniture('lower', 1, [10, 16, 22].flatMap((z): Rect[] => [[79, z, 86, z + 0.9], [92, z, 99, z + 0.9]]));

    const upper = { roof: true };
    for (const gallery of [[67.3, 1.3, 73, 32], [105, 1.3, 110.7, 32], [73, 27.5, 105, 32]] as Rect[]) {
      block(gallery, DECK, UPPER, LIGHT, upper);
    }
    const rails: Rect[] = [
      [72.85, 3.6, 73, 27.5], [105, 3.6, 105.15, 27.5], [73, 27.5, 105, 27.65], [73.2, 31.85, 104.8, 32],
    ];
    for (const rail of rails) block(rail, UPPER, UPPER + 1, DARK, upper);
    steps({ axis: 'x', start: 79, end: 73, across: [1.4, 3.6] }, GROUND, UPPER - GROUND, 14);
    steps({ axis: 'x', start: 99, end: 105, across: [1.4, 3.6] }, GROUND, UPPER - GROUND, 14);
    crates('upper', [[68, 9], [68, 26], [108.5, 9], [108.5, 27], [88.3, 29]]);

    at(18, 1.5, () => {
      const top = 17;
      const lookout = GROUND + 6;
      const sill = lookout + 0.9;
      const head = lookout + 2.9;
      walls(westTower, 0.8, 0, top, WHITE, [
        ['E', 31.5, 33, 0, GROUND + 2.6],
        ['S', 50, 54, sill, head], ['W', 34, 37, sill, head],
      ]);
      steps({ axis: 'x', start: 52.6, end: 49.6, across: [31.3, 32.7] }, GROUND, 3, 10);
      block([48, 31.3, 49.6, 32.7], 0, GROUND + 3, MIDDLE);
      steps({ axis: 'z', start: 32.7, end: 35.7, across: [48, 49.6] }, GROUND + 3, 3, 10);
      block([48, 35.7, 49.6, 37.2], lookout - 0.3, lookout, MIDDLE);
      block([49.6, 33.2, 54.4, 37.2], lookout - 0.3, lookout, MIDDLE);
      block([49.6, 33.2, 54.4, 33.35], lookout, lookout + 1, DARK);
      block([49.6, 33.35, 49.75, 35.7], lookout, lookout + 1, DARK);
      block(westTower, top, top + 0.4, LIGHT, upper);
    });
    block([104.8, 32, 112.8, 39.5], 0, 17.4, WHITE);
    // The bell tower is narrower than the tower shaft. The boxes follow the outline of the model.
    for (const x of [65.6, 105.2]) {
      block([x, 32.4, x + 7.2, 39.1], 17.4, 26, WHITE, upper);
      block([x + 1.2, 33.5, x + 6, 38], 26, 32, WHITE, upper);
      block([x + 2.6, 34.7, x + 4.6, 36.8], 32, 35, WHITE, upper);
    }
  }

  function sagrario() {
    building({
      area: [114, 8, 130, 38],
      shade: MIDDLE,
      doors: [['S', 120, 123], ['N', 120, 123], ['E', 28, 31]],
      gates: [['W', 20, 23], ['E', 14.6, 17.4]],
      windows: 'SE',
      stairs: [{ axis: 'z', start: 36, end: 30, across: [115.2, 117.4] }],
    });
    block([118, 19, 126, 27], EAVES + 0.4, 12, LIGHT, { roof: true });
    block([119.5, 20.5, 124.5, 25.5], 12, 14, WHITE, { roof: true });
    partition([115, 24.8, 129, 25.2], 'lower', [[125, 127.5]]);
    partition([115, 26.8, 129, 27.2], 'upper', [[119, 121.5]]);
    crates('lower', [[118, 14], [125, 19], [126, 33]]);
    crates('upper', [[124, 21], [118, 12], [125, 32]]);
  }

  function atrium() {
    for (const [x0, x1] of [[52, 62], [66, 75], [80.5, 85], [93, 98], [103, 114], [124, 134]]) {
      block([x0, 45.4, x1, 45.7], GROUND, GROUND + 1.2, DARK);
      const count = Math.round((x1 - x0) / 2.5);
      const width = (x1 - x0) / count;
      for (let i = 0; i < count; i++) {
        kits.calle.push({ name: 'reja', x: x0 + width * (i + 0.5), y: GROUND, z: 45.55, scale: [width / 2.5, 1, 1], detail: 18 });
      }
    }
    for (const [x, z] of [[53, 6], [62, 9], [53, 17], [55, 30], [62, 34], [133, 25], [133, 41]]) {
      tree(x, z);
      kits.calle.push({ name: 'arbol', x, y: GROUND, z, yaw: (x + z) * Math.PI / 2, detail: 22 });
    }
    streetPlanter([56, 11, 61, 13], true);
    streetPlanter([54, 25.5, 62, 27.5], true);
    streetPlanter([117, 3, 122, 5], true);
    streetPlanter([128, 3.5, 134, 5.5], true);
    kiosk(57, 2);
    streetPlanter([68, 42, 74, 43.8], true);
    streetPlanter([106, 41.8, 112, 43.6], true);
  }

  function ruins() {
    walls([108, 6, 138, 38], 0.7, 0, 2.4, MIDDLE, [['W', 18, 22, 0, 2.4], ['S', 123, 128, 0, 2.4]]);
    slab([109, 7, 137, 37], [PIT], PIT_FLOOR - 0.3, -0.3, DARK);
    block([109, 7, 137, 37], PIT_FLOOR - 0.3, PIT_FLOOR, 0.6);
    block([109.4, 18.4, 117, 21.4], GROUND - 0.2, GROUND, DARK);
    steps({ axis: 'z', start: 34.5, end: 36.5, across: [123, 128] }, PIT_FLOOR, 1.5, 5);
    const tiers: [Rect, number, number][] = [
      [[117, 10, 135, 30], GROUND, LIGHT],
      [[119, 12, 133.5, 28], 2.15, 0.72],
      [[121, 14, 132, 26], UPPER, LIGHT],
    ];
    for (const [area, top, shade] of tiers) block(area, PIT_FLOOR, top, shade);
    for (const across of [[14.8, 18.2], [21.6, 25.2]] as const) {
      steps({ axis: 'x', start: 115.5, end: 121, across }, PIT_FLOOR, UPPER - PIT_FLOOR, 18, WHITE);
    }
    for (const area of [[124, 14.5, 131, 19], [124, 21, 131, 25.5]] as Rect[]) {
      const [x0, z0, x1, z1] = area;
      block(area, UPPER, 7.2, MIDDLE);
      block([x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2], 7.2, 7.7, WHITE);
    }
    for (const area of [[111, 9, 114, 12], [111, 27, 115, 30], [118.6, 32, 121, 34.4], [128.4, 32.4, 134, 34]] as Rect[]) {
      block(area, PIT_FLOOR, PIT_FLOOR + 1.9, MIDDLE);
    }
  }

  function palace() {
    const [x0, z0, x1, z1] = PALACE;
    const top = 14;
    const doors: Span[] = [['W', 65, 69], ['W', 97, 103], ['W', 131, 135], ['N', 185, 188]];
    building({
      area: PALACE,
      shade: LIGHT,
      doors,
      gates: [['N', 171.3, 173.8], ['W', 147.4, 149.9], ['W', 98.5, 101.5], ['W', 66, 68], ['W', 132, 134]],
      windows: 'W',
      blind: [['W', 40, 50], ['W', 150, 160]],
      patios: [[166, 54, 186, 72], [164, 84, 190, 116], [166, 128, 186, 146]],
      stairs: [
        { axis: 'x', start: 184, end: 178, across: [42, 44.4] },
        { axis: 'x', start: 184, end: 178, across: [79.4, 81.8] },
        { axis: 'x', start: 184, end: 178, across: [155.6, 158] },
      ],
      top,
    });

    const skyline = { roof: true };
    const flat = { solid: false };
    facadeWindows(PALACE, 'W', 1.2, [...doors, ['W', 40, 50], ['W', 150, 160]], flat);
    facadeWindows(PALACE, 'W', 10.2, [['W', 40, 50], ['W', 150, 160]], { ...flat, ...skyline });
    for (const [from, to] of [[4.0, 4.3], [9.0, 9.3], [13.6, 14.3]]) {
      block([x0 - 0.25, z0 + 10, x0, z1 - 10], from, to, WHITE, { ...flat, ...skyline });
    }
    for (const [from, to] of [[z0, z0 + 10], [z1 - 10, z1]]) {
      block([x0 - 0.7, from, x0, to], 0, 17, MIDDLE);
      block([x0, from, x0 + 9.3, to], top, 17, MIDDLE, skyline);
      block([x0 - 1, from, x0 + 9.6, to], 17, 17.6, WHITE, skyline);
      facadeWindows([x0 - 0.7, from, x1, to], 'W', 5, [], flat);
      facadeWindows([x0 - 0.7, from, x1, to], 'W', 10.2, [], flat);
    }
    for (const [, from, to] of doors.slice(0, 3)) {
      for (const jamb of [[from - 1.2, from], [to, to + 1.2]]) {
        block([x0 - 0.5, jamb[0], x0, jamb[1]], 0, EAVES, WHITE);
      }
      block([x0 - 0.5, from, x0, to], GROUND + 3.5, UPPER, WHITE);
      block([x0 - 1.4, from - 1.2, x0, to + 1.2], DECK, UPPER, WHITE);
      slab([x0 - 1.4, from - 1.2, x0, to + 1.2], [[x0 - 1.25, from - 1.05, x0, to + 1.05]], UPPER, UPPER + 1, DARK);
      block([x0 - 0.5, from - 1.2, x0, to + 1.2], EAVES, EAVES + 0.6, WHITE, skyline);
    }
    for (const side of [[97, 98.6], [101.4, 103]]) block([x0 - 0.3, side[0], x0 + 1.5, side[1]], top, 17.5, WHITE, skyline);
    block([x0 - 0.3, 97, x0 + 1.5, 103], 17.5, 18.3, WHITE, skyline);
    block([x0 + 0.1, 99.4, x0 + 1.1, 100.6], 15.8, 17.2, BLACK, skyline);
    block([x0 + 0.5, 99.9, x0 + 0.7, 100.1], 18.3, 23, WHITE, skyline);

    partition([151, 77.8, 199, 78.2], 'lower', [[154, 157], [192, 195]]);
    partition([151, 121.8, 199, 122.2], 'lower', [[158, 161], [192, 195]]);
    partition([151, 75.7, 199, 76.1], 'upper', [[158, 161], [194, 197]]);
    partition([151, 120.9, 199, 121.3], 'upper', [[154, 157], [192, 195]]);
    for (const [wall, gap] of [[62, 160], [74, 153], [90, 160], [110, 153], [127, 160], [139, 153]]) {
      partition([151, wall, 163.5, wall + 0.4], 'lower', [[gap, gap + 2.5]]);
    }
    for (const [wall, gap] of [[58.9, 153], [70.7, 160], [90.7, 153], [108.9, 160], [128.9, 153], [140, 160]]) {
      partition([151, wall, 163.5, wall + 0.4], 'upper', [[gap, gap + 2.5]]);
    }
    for (const [wall, gap] of [[62, 194], [100, 195], [137, 194]]) {
      partition([190.6, wall, 199, wall + 0.4], 'lower', [[gap, gap + 2.5]]);
      partition([190.6, wall + 4, 199, wall + 4.4], 'upper', [[gap - 1, gap + 1.5]]);
    }

    block([173, 96, 181, 104], 0, GROUND + 0.8, WHITE);
    block([176, 99, 178, 101], GROUND + 0.8, GROUND + 3, LIGHT);
    for (const z of [89, 111]) for (const x of [168.5, 185.5]) tree(x, z);
    planter([168, 98.5, 169.8, 101.5], true);
    planter([174, 108, 180, 110], true);
    planter([174, 90, 180, 92], true);
    planter([173, 60, 179, 66], true);
    planter([173, 134, 179, 140], true);
    crates('lower', [
      [153, 45], [162, 48], [174, 47], [192, 50], [196, 68], [155, 83], [160, 96], [156, 105], [194, 88], [194, 110],
      [155, 118], [162, 125], [194, 128], [195, 150], [168, 150], [154, 153], [170, 57], [181, 69], [170, 142], [182, 131],
    ]);
    crates('upper', [
      [160, 45], [168, 49], [190, 47], [196, 60], [155, 80], [158, 98], [161, 113], [172, 118.5], [184, 118.5],
      [194, 90], [196, 112], [160, 132], [170, 149], [188, 152], [196, 140], [155, 144], [190, 80],
    ]);
  }

  function closedBlocks() {
    kits.calle.push({ name: 'fachadas', x: 175, z: 85 });
    block([188, 0, 200, 35], 0, 10, MIDDLE);
    facadeWindows([188, 0, 200, 35], 'S', 1.6);
    facadeWindows([188, 0, 200, 35], 'S', 5.4);
    block([150, 160, 200, 170], 0, 9, MIDDLE);
    facadeWindows([150, 160, 200, 170], 'W', 1.6);
    facadeWindows([150, 160, 200, 170], 'W', 5.4);
  }

  function bridges() {
    // The first three crossings share a span, as do the two 16 m runs.
    // The short eastern threshold belongs to the same mesh as its deck.
    kits.calle.push(
      { name: 'pasarela', x: 23.5, z: 42 }, { name: 'pasarela', x: 17.5, z: 88 }, { name: 'pasarela', x: 25.5, z: 134 },
      { name: 'viaducto', x: 44, z: 157.5 }, { name: 'viaducto', x: 96, z: 153.5 },
      { name: 'oriente', x: 140.65, z: 148.65 }, { name: 'sur', x: 172.55, z: 31 },
      { name: 'corto', x: 113, z: 21.5 }, { name: 'largo', x: 51, z: 21.5 },
    );
    bridge('z', 38, 46, [22, 25]);
    bridge('z', 84, 92, [16, 19]);
    bridge('z', 130, 138, [24, 27]);
    bridge('x', 36, 52, [156, 159], [44]);
    bridge('x', 88, 104, [152, 155], [96]);
    bridge('x', 132, 149.3, [147.4, 149.9], [141]);
    block([149.3, 147.25, 150, 150.05], DECK, UPPER, WHITE);
    bridge('z', 22, 40, [171.3, 173.8], [33.6]);
    part('puente', () => bridge('x', 130, 171, [14.6, 17.4], [136.5, 147, 157.5]));
    bridge('x', 112, 114, [20, 23]);
    bridge('x', 36, 66, [20, 23], [44, 55]);
  }

  function generator(x: number, z: number) {
    prop('generador', x, GROUND, z, 0);
    part('vehiculos', () => block([x - 0.28, z - 0.48, x + 0.28, z + 0.48], GROUND, GROUND + 0.85, DARK, { surface: 'metal' }));
  }

  function stage() {
    const floor = GROUND + 1.2;
    block([81, 52, 96, 60.5], 0, floor, MIDDLE);
    block([81, 52, 96, 53.2], floor, 5.4, BLACK);
    block([81, 53.2, 82.6, 55.4], floor, 5.4, BLACK);
    block([94.4, 53.2, 96, 55.4], floor, 5.4, BLACK);
    block([81, 52, 96, 58.5], 5.4, 5.8, DARK, { roof: true });
    for (const x of [81.2, 95.4]) block([x, 58, x + 0.4, 58.4], floor, 5.4, BLACK);
    steps({ axis: 'z', start: 62.1, end: 60.5, across: [86, 91] }, GROUND, 1.2, 4, LIGHT);
    for (const x of [80.6, 94.2]) block([x, 60.8, x + 2.2, 62.8], GROUND, GROUND + 3.2, BLACK);
    generator(97.2, 55);
  }

  function tent() {
    const flap = GROUND + 2.4;
    walls([46, 71.5, 61, 82.5], 0.8, 0, GROUND + 3, WHITE, [
      ['N', 51.5, 55, 0, flap], ['S', 55.5, 58.5, 0, flap], ['E', 75.5, 78.5, 0, flap], ['W', 75.5, 78.5, 0, flap],
    ]);
    block([45.8, 71.3, 61.2, 82.7], GROUND + 3, GROUND + 3.3, LIGHT, { roof: true });
    block([48.5, 73.5, 58.5, 80.5], GROUND + 3.3, GROUND + 4.1, WHITE, { roof: true });
    furniture('lower', 1.2, [[48.2, 74, 51, 75.2], [55.4, 74, 59, 75.2], [50.2, 78.8, 54.4, 80]]);
    furniture('lower', 1.9, [[56.4, 77.2, 57.6, 79.6]]);
    generator(45.2, 80);
  }

  function offering() {
    block([82, 75, 94, 85], GROUND, GROUND + 1.6, MIDDLE);
    block([83.6, 76.3, 92.4, 83.7], GROUND + 1.6, GROUND + 2.9, LIGHT);
    block([85.1, 77.5, 90.9, 82.5], GROUND + 2.9, GROUND + 4.1, MIDDLE);
    block([87, 79, 89, 81], GROUND + 4.1, GROUND + 4.6, DARK);
    part('ofrenda', () => block([87.07, 79.07, 88.93, 80.93], GROUND + 4.6, GROUND + 6.7, WHITE));
    prop('calavera-cubica', 88, GROUND + 4.6, 80, -Math.PI / 2);
  }

  function flagpole() {
    block([64.5, 61.5, 76.5, 73.5], 0, GROUND + 0.6, MIDDLE);
    block([66, 63, 75, 72], 0, GROUND + 1.8, LIGHT);
    for (const x of [64.1, 76.5]) block([x, 65.8, x + 0.4, 69.2], 0, GROUND + 0.3, WHITE);
    for (const [start, end] of [[64.8, 66], [76.2, 75]]) {
      steps({ axis: 'x', start, end, across: [65.8, 69.2] }, GROUND + 0.6, 0.9, 3, WHITE);
    }
    block([70.25, 67.25, 70.75, 67.75], GROUND + 1.8, 30, WHITE);
    for (const [i, shade] of [DARK, WHITE, BLACK].entries()) {
      const x = 70.75 + i * 3.6;
      const wave = [0, 0.25, 0.05][i];
      block([x, 67.4 + wave, x + 3.6, 67.55 + wave], 23 - i * 0.2, 29.4 - i * 0.2, shade, { solid: false });
    }
  }

  function plaza() {
    const rows: [number, number[]][] = [
      [60, [55, 58.9, 65.4, 69.3, 76]],
      [65.3, [55, 61.2, 65.1, 72, 75.9]],
      [70.6, [57, 60.9, 67.4, 71.3, 78]],
      [75.9, [55, 61.5, 65.4, 72, 75.9]],
      [81.2, [57, 60.9, 67.4, 74]],
    ];
    for (const [z, columns] of rows) for (const x of columns) stall(x, z);
    for (const [z, columns] of [[78, [112, 115.9, 122.4]], [83.3, [109, 115.5, 119.4, 126]], [88.6, [112, 118.5, 122.4]]] as [number, number[]][]) {
      for (const x of columns) stall(x, z);
    }
    part('plaza', () => {
      at(33, 10, stage);
      at(11, 42, tent);
      at(33, 37, offering);
      at(22.5, 25.5, flagpole);
    });
    kits.plaza.push(
      { name: 'escenario', x: 121.5, z: 66.25 },
      { name: 'carpa', x: 64.5, z: 119 },
      { name: 'ofrenda', x: 121, z: 117 },
      { name: 'bandera', x: 93, z: 93 },
    );

    const trucks: Rect[] = [[86, 60, 8, 2.7], [99, 66, 2.7, 8], [77, 108, 8, 2.7], [97, 117, 2.7, 8], [55, 95, 2.7, 8], [104, 105, 8, 2.7]];
    for (const [x, z, width, depth] of trucks) vehicle(x, z, width, depth, GROUND);
    const hedges: Rect[] = [
      [62, 90, 70, 92.4], [76, 90, 78.4, 97], [66, 99, 74, 101.4], [104, 92, 106.4, 99], [110, 98, 118, 100.4],
      [124, 97, 126.4, 104], [88, 76, 95, 78.4], [104, 76, 106.4, 82], [88, 106, 95, 108.4], [82, 118, 90, 120.4],
      [58, 107, 65, 109.4], [106, 122, 112, 124.4],
    ];
    for (const area of hedges) streetPlanter(area, true);
    for (const area of [[84, 70, 89, 71.6], [94, 84, 99, 85.6], [70, 105, 71.6, 110], [101, 101, 106, 102.6], [130, 76, 131.6, 82]] as Rect[]) {
      streetPlanter(area, false);
    }
    const freight: [number, number][] = [
      [83, 82], [102, 88], [81, 101], [100, 112], [91, 113], [76, 122], [90, 125], [103, 60], [108, 72], [130, 92],
      [129, 108], [131, 118], [120, 126], [54, 88], [74, 116], [96, 71],
    ];
    part('plaza', () => crates('lower', freight));
    for (const [x, z] of freight) kits.plaza.push({ name: 'caja', x: x + 0.7, y: GROUND, z: z + 0.7, detail: 13 });
  }

  function streets() {
    const vehicles: Rect[] = [
      [38, 1.5, 11, 2.6], [45.5, 26, 2.6, 9], [40, 48.5, 2.6, 10], [47, 74, 2, 4.4], [40, 86.7, 8, 2.6], [46.5, 103, 2.4, 8],
      [40, 120, 2, 4.4], [42, 136, 8, 2.6], [42.2, 139.5, 2.6, 9], [39, 166.5, 11, 2.6],
      [137, 1.5, 11, 2.6], [138, 21, 2.6, 9], [142, 41, 2, 4.4], [136, 52.5, 2.6, 8], [142.5, 74, 2.4, 8], [136, 88, 2, 4.4],
      [137, 106, 8, 2.6], [142.5, 122, 2.6, 8], [136, 136, 2.6, 8], [138, 166.5, 11, 2.6],
      [60, 134, 9, 2.6], [78, 138, 4.4, 2], [106, 137.5, 9, 2.6], [122, 133.5, 4.4, 2],
      [57, 49, 9, 2.6], [78.4, 52, 4.4, 2], [104, 49, 9, 2.6], [124, 52, 4.4, 2],
      [90.5, 158, 2, 4.4], [100, 147.5, 2, 4.4], [89.5, 166.8, 13, 2.6],
      [31.4, 41, 4.4, 2], [2, 40, 2.6, 5], [10, 88.6, 8, 2.4], [26, 133, 8, 2.4], [8, 132, 4.4, 2],
      [160, 36.2, 8, 2.4], [189.4, 37.8, 4.4, 2],
    ];
    for (const [x, z, width, depth] of vehicles) vehicle(x, z, width, depth);
    for (const [x, z] of [
      [39, 12], [46.5, 40], [46.5, 63], [39, 77], [39, 98], [46.5, 113], [39, 129], [47, 160], [145, 8], [136.5, 33],
      [143, 52], [136, 72], [143, 90], [136.5, 98], [143.4, 114], [136, 128], [143, 140], [135, 155], [145, 160],
      [72, 138], [92, 132.5], [98, 139], [117, 139], [130, 139.5], [72, 51], [94, 48.5], [116, 51.5], [130, 48.5],
      [18, 39.5], [4, 86], [27, 85.5], [18, 132], [2, 133.5], [92.5, 147], [100.5, 145], [152, 36.6], [177, 36.2],
    ]) {
      kiosk(x, z);
    }
    for (const area of [
      [38.5, 21, 42.5, 21.6], [40, 34, 45, 34.6], [42, 67, 45, 67.6], [42, 83, 47, 83.6], [40, 111, 44, 111.6], [44, 125, 49, 125.6],
      [45, 142, 50, 142.6], [38.5, 161, 43, 161.6], [142, 28, 147, 28.6], [138, 48, 142, 48.6], [138, 70, 142, 70.6],
      [138, 84, 143, 84.6], [138, 95, 143, 95.6], [136, 118, 141, 118.6], [138, 133, 143, 133.6], [139, 145, 143, 145.6],
      [140, 156, 144, 156.6], [56, 138.5, 56.6, 142], [86, 133, 86.6, 137], [104, 133, 104.6, 136.5], [114, 133, 114.6, 137],
      [54, 52, 54.6, 55.5], [69, 47.5, 69.6, 50.5], [89, 52, 89.6, 55.5], [101, 52, 101.6, 55.5],
    ] as Rect[]) {
      block(area, 0, 1.15, WHITE);
      const [x0, z0, x1, z1] = area;
      const w = x1 - x0;
      const d = z1 - z0;
      kits.calle.push({
        name: 'barrera', x: (x0 + x1) / 2, z: (z0 + z1) / 2,
        yaw: w < d ? Math.PI / 2 : 0, scale: [Math.max(w, d) / 4, 1, 1], detail: 18,
      });
    }
    for (const area of [
      [49.5, 9, 53.5, 10.6], [49.8, 37, 53.5, 38.6], [50, 58, 53.4, 59.6], [49.6, 78, 53.4, 79.6], [50, 100, 53.4, 101.6], [49.4, 117, 53.4, 118.6],
      [132.6, 14, 137, 15.6], [132.6, 46, 136.6, 47.6], [132.8, 64, 136.4, 65.6], [132.8, 84, 136, 85.6], [132.8, 103, 136.6, 104.6],
      [132.8, 121, 136.4, 122.6], [36.4, 43, 38, 47], [63, 42.6, 64.6, 48], [84, 42.6, 85.6, 48], [101, 42.6, 102.6, 48], [121.5, 42.6, 123.1, 48],
      [144.6, 26, 149, 27.6], [145.4, 72, 148.4, 73.6], [145.4, 95, 148.4, 96.6], [145.4, 138, 148.4, 139.6], [145.4, 152, 149, 153.6],
      [138.4, 62, 142, 63.6], [139.4, 100, 142.6, 101.6], [139, 128, 142.4, 129.6], [52.4, 88, 56.4, 89.6], [52.8, 111, 56.4, 112.6],
      [52.6, 23, 56, 24.6], [38.4, 59.6, 42, 61.2], [38.4, 107, 42, 108.6], [38.4, 137, 41, 138.6], [36.6, 90, 39.6, 91.6],
      [53, 129, 54.6, 133], [74.5, 128.6, 76.1, 133], [103, 128.6, 104.6, 132.4], [125, 128.6, 126.6, 133], [84, 141, 85.6, 145],
      [108, 141, 109.6, 145], [84, 53.4, 85.6, 57], [111, 53.4, 112.6, 57], [71, 53.8, 72.6, 57.4],
    ] as Rect[]) {
      streetPlanter(area, true);
    }
    for (const [x, z] of [[146.8, 58], [146.8, 84], [146.8, 110], [146.8, 126]]) streetPlanter([x - 0.8, z, x + 1.6, z + 4], true);
  }

  function metroEntrance([x0, z0, x1, z1]: Rect, entrance: 'W' | 'E') {
    kits.calle.push({ name: 'boca', x: (x0 + x1) / 2, z: (z0 + z1) / 2, yaw: entrance === 'W' ? 0 : Math.PI });
    const parapet = GROUND + 1.1;
    block([x0, z0 - 0.35, x1, z0 + 0.05], TUNNEL_FLOOR, parapet, LIGHT);
    block([x0, z1 - 0.05, x1, z1 + 0.35], TUNNEL_FLOOR, parapet, LIGHT);
    const [bottom, top] = entrance === 'W' ? [x1, x0] : [x0, x1];
    const far: Rect = entrance === 'W' ? [x1 - 0.05, z0 - 0.35, x1 + 0.3, z1 + 0.35] : [x0 - 0.3, z0 - 0.35, x0 + 0.05, z1 + 0.35];
    block(far, TUNNEL_CEILING, parapet, LIGHT);
    steps({ axis: 'x', start: bottom, end: top, across: [z0 + 0.05, z1 - 0.05] }, TUNNEL_FLOOR, GROUND - TUNNEL_FLOOR, 13);
  }

  function tunnel() {
    const low = TUNNEL_FLOOR;
    const high = TUNNEL_CEILING;
    const south = [72.9, 124.1] as const;
    const north = [112.1, 62.9] as const;
    const halfWidth = 2.25;
    const angle = Math.atan2(south[1] - north[1], north[0] - south[0]);
    const length = Math.hypot(north[0] - south[0], south[1] - north[1]);
    const doorHalf = halfWidth / Math.sin(angle);
    const wallOffset = (halfWidth + 0.2) / Math.sin(angle);
    const center = [(south[0] + north[0]) / 2, (south[1] + north[1]) / 2] as const;

    for (const name of ['vestibulos', 'tunel']) kits.calle.push({ name, x: center[0], z: center[1] });
    block([52, 55, 130, 133], low - 0.3, low, 0.6);
    metroEntrance(WEST_METRO, 'W');
    metroEntrance(EAST_METRO, 'E');
    walls([66.2, 123.7, 76.8, 130.8], 0.8, low, high, LIGHT, [
      ['W', 126, 129, low, high], ['N', south[0] - doorHalf, south[0] + doorHalf, low, high],
    ]);
    walls([108.2, 56.7, 116.8, 63.3], 0.8, low, high, LIGHT, [
      ['E', 58, 61, low, high], ['S', north[0] - doorHalf, north[0] + doorHalf, low, high],
    ]);
    for (const z of [125.6, 129]) block([59, z, 66.2, z + 0.4], low, high, LIGHT);
    for (const z of [57.6, 61]) block([116.8, z, 122, z + 0.4], low, high, LIGHT);
    for (const offset of [-wallOffset, wallOffset]) {
      turnedBlock([center[0] + offset, center[1]], [length, 0.4], angle, low, high, LIGHT);
    }
    for (let i = 0; i < 7; i++) {
      const along = -27 + i * 9;
      const side = (i % 2 === 0 ? 1 : -1) * (halfWidth - 1.25);
      const x = center[0] + Math.cos(angle) * along + Math.sin(angle) * side;
      const z = center[1] - Math.sin(angle) * along + Math.cos(angle) * side;
      const column = i % 3 === 0;
      turnedBlock([x, z], [1, 2.5], angle, low, column ? high : low + 1.4, MIDDLE);
      kits.calle.push({ name: column ? 'pilar' : 'gabinete', x, y: low, z, yaw: angle });
    }
  }

  // Every bracket sits on an existing solid. Keep the breaker boxes inside
  // the pier outline and all projecting lights above head height.
  function fixtures() {
    const north = Math.PI, east = north / 2, west = -east;
    const wall = (name: string, x: number, z: number, y: number, yaw: number, size = 1, depth = size) =>
      kits.luces.push({ name, x, z, y, yaw, scale: [size, size, depth], detail: name === 'serpiente' ? 24 : 12 });

    // The tubes sit on the front lip of the newsstand canopy.
    for (const { name, x, z, yaw = 0 } of kits.plaza) {
      if (name !== 'quiosco') continue;
      const grid = x < 50 || (x < 134 && z < 90);
      kits.luces.push({
        name: grid ? 'neon-cian' : 'neon-rosa', yaw,
        x: x + 1.6 * Math.sin(yaw) - 0.29 * Math.cos(yaw),
        z: z + 1.6 * Math.cos(yaw) + 0.29 * Math.sin(yaw),
        y: 2.75, scale: [1, 0.55, 0.74], detail: 12,
      });
    }

    // On each pair of bridge piers the service panel faces out into the street.
    for (const [x, z, side] of [
      [44, 156.175, -1], [44, 158.825, 1], [96, 152.175, 1], [96, 154.825, -1],
      [141, 147.575, -1], [141, 149.725, 1], [44, 20.175, 1], [44, 22.825, -1],
      [55, 20.175, -1], [55, 22.825, 1],
    ]) {
      wall('caja-electrica', x + side * 0.349, z, 1.56, side * east, 0.61, 0.23);
      wall('farol', x + side * 0.349, z, 3.06, side * east, 0.79);
    }

    // Recessed plaster panels at the ends of the streets.
    for (const [x, z, yaw, toll] of [
      [43.83, 0, 0, 0], [55.09, 0, 0, 0], [122.48, 0, 0, 1], [139.25, 0, 0, 1],
      [0, 40.38, east, 0], [0, 90.08, east, 1], [0, 135.46, east, 1], [200, 37.83, west, 1],
      [43.94, 170, north, 0], [94.23, 170, north, 1], [100.09, 170, north, 0], [139.35, 170, north, 1],
    ]) {
      const dx = Math.sin(yaw), dz = Math.cos(yaw);
      const lamp = (name: string, along: number, height: number, size = 1, depth = size) =>
        wall(name, x + along * dz - 0.01 * dx, z - along * dx - 0.01 * dz, height, yaw, size, depth);
      const narrow = x === 0 || x === WIDTH;
      if (toll) lamp('serpiente', 0, 4.06, narrow ? 0.98 : 1.14);
      else lamp('neon-cian', 0, 3.69, 1.47);
      lamp('farol', narrow ? 1.31 : -1.71, 3.41);
      if (!narrow) lamp('farol', 1.73, 3.41);
      if (x === 0 || x === 55.09 || x === 122.48 || x === 100.09) {
        lamp('caja-electrica', narrow ? 1.31 : 1.73, 1.83, 0.91, 0.34);
      }
    }
  }

  part('calle', ground);
  part('monte-de-piedad', monteDePiedad);
  part('portales', () => {
    portales(46, [['N', 22, 25], ['S', 16, 19]]);
    portales(92, [['N', 16, 19], ['S', 24, 27]]);
  });
  part('hotel', hotel);
  part('ayuntamiento', ayuntamiento);
  part('edificio-gemelo', twinBuilding);
  part('catedral', cathedral);
  part('sagrario', sagrario);
  part('calle', atrium);
  part('ruinas', () => at(...RUINS_ORIGIN, ruins));
  part('palacio-nacional', palace);
  part('calle', closedBlocks);
  part('calle', bridges);
  part('calle', plaza);
  part('calle', streets);
  part('calle', tunnel);
  fixtures();
  return { boxes, exits, vehicles, props, kits, openings: GROUND_HOLES };
}
