import { subtract, type Box, type Part, type Rect } from './geometry';
import { VEHICLES, type Placement, type PropName, type VehicleName } from './modelos';

export type Side = 'N' | 'S' | 'W' | 'E';
export type Span = readonly [side: Side, from: number, to: number];
export type Opening = readonly [side: Side, from: number, to: number, bottom: number, top: number];
export type Style = Partial<Pick<Box, 'solid' | 'roof' | 'outlined' | 'color' | 'surface'>>;

// A window that a player can leave through. The rectangle is the hole in the wall.
export interface Exit {
  part?: Part;
  side: Side;
  area: Rect;
  floor: number;
  low: number;
  high: number;
}

export interface Stair {
  axis: 'x' | 'z';
  start: number;
  end: number;
  across: readonly [number, number];
}

export interface Building {
  area: Rect;
  upperArea?: Rect;
  shade: number;
  doors: readonly Span[];
  gates: readonly Span[];
  windows: string;
  // Stretches of facade with another wall in front. They have no windows.
  blind?: readonly Span[];
  stairs: readonly Stair[];
  patios?: readonly Rect[];
  top?: number;
}

export const WHITE = 0.95;
export const LIGHT = 0.8;
export const MIDDLE = 0.64;
export const DARK = 0.42;
export const BLACK = 0.2;

export const GROUND = 0.15;
export const UPPER = 4.15;
export const DECK = 3.85;
export const EAVES = 8.8;

const ROOF: Style = { roof: true };
const LEAVES: Style = { color: 0x4d7a52, surface: 'wood' };
const AWNINGS = [0x2f9d97, 0xb03a78, 0xb8812f] as const;
const RAIL = 0.15;
const DOOR_HEIGHT = 2.9;
const GATE_HEIGHT = 2.7;
// The open windows of the upper floors, in metres above that floor.
export const WINDOW = { width: 2.4, sill: 0.9, head: 3.1 };

const grow = ([x0, z0, x1, z1]: Rect, by: number): Rect => [x0 - by, z0 - by, x1 + by, z1 + by];

function windowSpans([x0, z0, x1, z1]: Rect, side: Side, spacing: number, size: number, skip: readonly Span[]): Span[] {
  const [from, to] = side === 'N' || side === 'S' ? [x0, x1] : [z0, z1];
  const count = Math.floor((to - from) / spacing);
  const step = (to - from) / count;
  return Array.from({ length: count }, (_, i): Span => {
    const center = from + step * (i + 0.5);
    return [side, center - size / 2, center + size / 2];
  }).filter(
    ([, a, b]) => !skip.some(([other, c, d]) => other === side && a < d + 0.4 && b > c - 0.4),
  );
}

export function createBuilder() {
  const boxes: Box[] = [];
  const exits: Exit[] = [];
  const vehicles: Placement[] = [];
  const props: Placement[] = [];
  let stalls = 0;
  let cars = 0;
  let current: Part | undefined;
  let originX = 0;
  let originZ = 0;

  function at(x: number, z: number, build: () => void) {
    const previous = [originX, originZ];
    originX += x;
    originZ += z;
    build();
    [originX, originZ] = previous;
  }

  function part(name: Part, build: () => void) {
    const previous = current;
    current = name;
    build();
    current = previous;
  }

  function prop(name: PropName, x: number, y: number, z: number, yaw: number) {
    props.push({ name, x: x + originX, y, z: z + originZ, yaw });
  }

  function turnedBlock(
    center: readonly [number, number],
    size: readonly [number, number],
    yaw: number,
    y0: number,
    y1: number,
    shade: number,
    style: Style = {},
  ) {
    boxes.push({
      x: center[0] + originX,
      y: (y0 + y1) / 2,
      z: center[1] + originZ,
      width: size[0],
      height: y1 - y0,
      depth: size[1],
      yaw,
      shade,
      solid: true,
      roof: false,
      outlined: true,
      part: current,
      ...style,
    });
  }

  function block([x0, z0, x1, z1]: Rect, y0: number, y1: number, shade: number, style?: Style) {
    turnedBlock([(x0 + x1) / 2, (z0 + z1) / 2], [x1 - x0, z1 - z0], 0, y0, y1, shade, style);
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
    style?: Style,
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
        block(footprint[side], low, high, shade, style);
      }
    }
  }

  function partition([x0, z0, x1, z1]: Rect, floor: 'lower' | 'upper', gaps: readonly (readonly [number, number])[]) {
    const [base, top] = floor === 'lower' ? [0, DECK] : [UPPER, EAVES];
    const alongX = x1 - x0 > z1 - z0;
    const face: Rect = alongX ? [x0, base, x1, top] : [z0, base, z1, top];
    const lintel = (floor === 'lower' ? GROUND : UPPER) + DOOR_HEIGHT;
    const holes = gaps.map(([from, to]): Rect => [from, base, to, lintel]);
    for (const [from, low, to, high] of subtract(face, holes)) {
      block(alongX ? [from, z0, to, z1] : [x0, from, x1, to], low, high, LIGHT, { roof: floor === 'upper' });
    }
  }

  function steps(
    { axis, start, end, across }: Stair,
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

  function stairwell({ axis, start, end, across }: Stair): Rect {
    const margin = start < end ? -0.5 : 0.5;
    const from = Math.min(start + margin, end);
    const to = Math.max(start + margin, end);
    return axis === 'x' ? [from, across[0], to, across[1]] : [across[0], from, across[1], to];
  }

  function stairToUpperFloor(stair: Stair) {
    steps(stair, GROUND, UPPER - GROUND, 14);
    const well = stairwell(stair);
    const [x0, z0, x1, z1] = grow(well, RAIL);
    const forward = stair.start < stair.end;
    const open: Rect =
      stair.axis === 'x'
        ? forward ? [well[2], z0, x1, z1] : [x0, z0, well[0], z1]
        : forward ? [x0, well[3], x1, z1] : [x0, z0, x1, well[1]];
    slab([x0, z0, x1, z1], [well, open], UPPER, UPPER + 1, DARK, ROOF);
  }

  function facadeWindows(area: Rect, sides: string, y: number, skip: readonly Span[] = [], style: Style = {}) {
    const relief = 0.06;
    const [x0, z0, x1, z1] = area;
    for (const side of sides as Iterable<Side>) {
      for (const [, a, b] of windowSpans(area, side, 4, 1.4, skip)) {
        const footprint: Record<Side, Rect> = {
          N: [a, z0 - relief, b, z0],
          S: [a, z1, b, z1 + relief],
          W: [x0 - relief, a, x0, b],
          E: [x1, a, x1 + relief, b],
        };
        block(footprint[side], y, y + 1.9, DARK, { solid: false, ...style });
      }
    }
  }

  function patio(area: Rect, top: number) {
    slab(grow(area, RAIL), [area], UPPER, UPPER + 1, DARK, ROOF);
    const [x0, z0, x1, z1] = area;
    const column = (x: number, z: number) => {
      const footprint: Rect = [x - 0.4, z - 0.4, x + 0.4, z + 0.4];
      block(footprint, 0, DECK, WHITE);
      block(footprint, UPPER, top, WHITE, ROOF);
    };
    const columns = Math.round((x1 - x0) / 4);
    for (let i = 0; i <= columns; i++) {
      for (const z of [z0, z1]) column(x0 + ((x1 - x0) * i) / columns, z);
    }
    const rows = Math.round((z1 - z0) / 4);
    for (let i = 1; i < rows; i++) {
      for (const x of [x0, x1]) column(x, z0 + ((z1 - z0) * i) / rows);
    }
  }

  function building(spec: Building) {
    const { area, shade, doors, gates, patios = [], top = EAVES + 0.4 } = spec;
    const upperArea = spec.upperArea ?? area;
    const windows = [...(spec.windows as Iterable<Side>)].flatMap((side) =>
      windowSpans(upperArea, side, 5, 2, [...gates, ...(spec.blind ?? [])]).map(([side, a, b]): Span => [side, (a + b - WINDOW.width) / 2, (a + b + WINDOW.width) / 2]),
    );
    walls(area, 1, 0, DECK, shade, doors.map(([side, a, b]): Opening => [side, a, b, 0, GROUND + (b - a > 3.5 ? 3.5 : DOOR_HEIGHT)]));
    walls(upperArea, 1, DECK, EAVES, shade, [
      ...gates.map(([side, a, b]): Opening => [side, a, b, UPPER, UPPER + GATE_HEIGHT]),
      ...windows.map(([side, a, b]): Opening => [side, a, b, UPPER + WINDOW.sill, UPPER + WINDOW.head]),
    ], ROOF);
    const [x0, z0, x1, z1] = upperArea;
    for (const [side, a, b] of windows) {
      const holes: Record<Side, Rect> = { N: [a, z0, b, z0 + 1], S: [a, z1 - 1, b, z1], W: [x0, a, x0 + 1, b], E: [x1 - 1, a, x1, b] };
      exits.push({ part: current, side, area: holes[side], floor: UPPER, low: UPPER + WINDOW.sill, high: UPPER + WINDOW.head });
    }
    slab(grow(upperArea, -1), [...patios, ...spec.stairs.map(stairwell)], DECK, UPPER, LIGHT, ROOF);
    slab(upperArea, patios, EAVES, top, MIDDLE, ROOF);
    for (const area of patios) patio(area, EAVES);
    for (const stair of spec.stairs) stairToUpperFloor(stair);
  }

  function bridge(
    axis: 'x' | 'z',
    from: number,
    to: number,
    across: readonly [number, number],
    supports: readonly number[] = [],
  ) {
    const place = (a: number, b: number, c: number, d: number): Rect => (axis === 'x' ? [a, c, b, d] : [c, a, d, b]);
    const [near, far] = across;
    block(place(from, to, near - RAIL, far + RAIL), DECK, UPPER, WHITE);
    block(place(from, to, near - RAIL, near), UPPER, UPPER + 1, DARK);
    block(place(from, to, far, far + RAIL), UPPER, UPPER + 1, DARK);
    for (let i = 0, start = from + 1.5; start + 2.5 < to; i++, start += 4.5) {
      const side = i % 2 === 0 ? [near - RAIL, near] : [far, far + RAIL];
      block(place(start, start + 2.5, side[0], side[1]), UPPER + 1, UPPER + 2.2, MIDDLE);
    }
    for (let i = 0, start = from + 9; start + 7 < to; i++, start += 9) {
      const side = i % 2 === 0 ? [near, near + 1.3] : [far - 1.3, far];
      block(place(start, start + 1.2, side[0], side[1]), UPPER, UPPER + 1.2, MIDDLE);
    }
    for (const support of supports) {
      block(place(support - 0.4, support + 0.4, near - RAIL, near + 0.5), 0, DECK, MIDDLE);
      block(place(support - 0.4, support + 0.4, far - 0.5, far + RAIL), 0, DECK, MIDDLE);
    }
  }

  function tree(x: number, z: number) {
    block([x - 0.2, z - 0.2, x + 0.2, z + 0.2], GROUND, GROUND + 2.2, DARK);
    block([x - 1.1, z - 1.1, x + 1.1, z + 1.1], GROUND + 2.2, GROUND + 4, MIDDLE, LEAVES);
    block([x - 0.7, z - 0.7, x + 0.7, z + 0.7], GROUND + 4, GROUND + 4.8, MIDDLE, LEAVES);
  }

  function crates(floor: 'lower' | 'upper', positions: readonly (readonly [number, number])[]) {
    const base = floor === 'lower' ? GROUND : UPPER;
    for (const [x, z] of positions) block([x, z, x + 1.4, z + 1.4], base, base + 1.4, DARK, { roof: floor === 'upper', surface: 'wood' });
  }

  function furniture(floor: 'lower' | 'upper', height: number, areas: readonly Rect[]) {
    const base = floor === 'lower' ? GROUND : UPPER;
    for (const area of areas) block(area, base, base + height, DARK, { roof: floor === 'upper', surface: 'wood' });
  }

  function planter([x0, z0, x1, z1]: Rect, hedge: boolean) {
    block([x0, z0, x1, z1], 0, GROUND + 0.8, LIGHT);
    block([x0 + 0.25, z0 + 0.25, x1 - 0.25, z1 - 0.25], GROUND + 0.8, GROUND + (hedge ? 2.5 : 1.1), MIDDLE, LEAVES);
  }

  function vehicle(x: number, z: number, width: number, depth: number, base = 0) {
    const long = width > depth;
    const length = Math.max(width, depth);
    const name: VehicleName =
      length > 8.5 ? 'camion-lona' : length > 6 ? 'camion-caja' : cars++ % 2 ? 'taxi' : 'auto';
    const center = [x + width / 2, z + depth / 2] as const;
    vehicles.push({ name, x: center[0] + originX, y: base, z: center[1] + originZ, yaw: long ? Math.PI : Math.PI / 2 });
    part('vehiculos', () => {
      for (const { from, to, half, top } of VEHICLES[name]) {
        const footprint: Rect = long
          ? [center[0] - to, center[1] - half, center[0] - from, center[1] + half]
          : [center[0] - half, center[1] - to, center[0] + half, center[1] - from];
        block(footprint, base, base + top, LIGHT, { surface: 'metal' });
      }
    });
  }

  function kiosk(x: number, z: number) {
    block([x, z, x + 2.6, z + 2.6], 0, 2.6, MIDDLE, { surface: 'metal' });
    block([x - 0.3, z - 0.3, x + 2.9, z + 2.9], 2.6, 2.85, WHITE);
  }

  function stall(x: number, z: number) {
    const x1 = x + 3.7;
    const z1 = z + 2.8;
    block([x + 0.3, z + 0.7, x1 - 0.3, z1 - 0.3], GROUND, GROUND + 1.1, MIDDLE, { surface: 'wood' });
    block([x + 0.1, z + 0.1, x1 - 0.1, z + 0.2], GROUND, GROUND + 2.4, LIGHT);
    for (const px of [x + 0.1, x1 - 0.2]) block([px, z1 - 0.2, px + 0.1, z1 - 0.1], GROUND, GROUND + 2.4, BLACK);
    const awning = { color: AWNINGS[stalls % AWNINGS.length] };
    block([x, z, x1, z1], GROUND + 2.4, GROUND + 2.6, WHITE, awning);
    block([x + 0.7, z + 0.6, x1 - 0.7, z1 - 0.6], GROUND + 2.6, GROUND + 3, WHITE, awning);
    const goods = (['bascula', 'bateria', 'calavera', 'carrete'] as const)[stalls++ % 4];
    prop(goods, x + 0.9 + (stalls % 3) * 0.7, GROUND + 1.1, z + 1.7, -Math.PI / 2);
  }

  return {
    boxes, exits, vehicles, props, at, part, prop, block, turnedBlock, slab, walls, partition, steps, facadeWindows, building, bridge,
    tree, crates, furniture, planter, vehicle, kiosk, stall,
  };
}
