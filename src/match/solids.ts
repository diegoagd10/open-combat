import { toLocal, toWorldDirection, type Box } from '../geometry';

export type Point = [x: number, y: number, z: number];

export interface RayHit {
  distance: number;
  box: Box | null;
  normal: Point;
}

const CELL = 4;
const MARGIN = 0.5;

// Spreads the boxes over a grid so each query checks only the nearby ones.
export class Solids {
  private readonly cells: Box[][] = [];
  private readonly stamp = new Map<Box, number>();
  private readonly columns: number;
  private readonly rows: number;
  private query = 0;
  private readonly cover?: Solids;

  constructor(
    readonly all: readonly Box[],
    width: number,
    depth: number,
    // What stops the bullets, if it is not the same as what stops the bodies.
    cover?: readonly Box[],
  ) {
    if (cover) this.cover = new Solids(cover, width, depth);
    this.columns = Math.ceil(width / CELL) + 2;
    this.rows = Math.ceil(depth / CELL) + 2;
    for (let i = 0; i < this.columns * this.rows; i++) this.cells.push([]);
    for (const box of all) {
      const cos = Math.abs(Math.cos(box.yaw));
      const sin = Math.abs(Math.sin(box.yaw));
      const halfX = (box.width * cos + box.depth * sin) / 2 + MARGIN;
      const halfZ = (box.width * sin + box.depth * cos) / 2 + MARGIN;
      for (let row = this.row(box.z - halfZ); row <= this.row(box.z + halfZ); row++) {
        for (let column = this.column(box.x - halfX); column <= this.column(box.x + halfX); column++) {
          this.cells[row * this.columns + column].push(box);
        }
      }
      this.stamp.set(box, 0);
    }
  }

  near(x: number, z: number, reach: number): Box[] {
    const found: Box[] = [];
    this.query++;
    for (let row = this.row(z - reach); row <= this.row(z + reach); row++) {
      for (let column = this.column(x - reach); column <= this.column(x + reach); column++) {
        for (const box of this.cells[row * this.columns + column]) {
          if (this.stamp.get(box) === this.query) continue;
          this.stamp.set(box, this.query);
          found.push(box);
        }
      }
    }
    return found;
  }

  ray(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, limit: number, bullet = false): RayHit {
    if (bullet && this.cover) return this.cover.ray(ox, oy, oz, dx, dy, dz, limit);
    const hit: RayHit = { distance: limit, box: null, normal: [0, 1, 0] };
    let column = this.column(ox);
    let row = this.row(oz);
    const stepX = Math.sign(dx);
    const stepZ = Math.sign(dz);
    const edge = (cell: number, step: number) => (cell - 1 + (step > 0 ? 1 : 0)) * CELL;
    let nextX = dx ? (edge(column, stepX) - ox) / dx : Infinity;
    let nextZ = dz ? (edge(row, stepZ) - oz) / dz : Infinity;
    const strideX = dx ? CELL / Math.abs(dx) : Infinity;
    const strideZ = dz ? CELL / Math.abs(dz) : Infinity;
    for (let entered = 0; entered <= hit.distance; ) {
      for (const box of this.cells[row * this.columns + column]) crossBox(box, ox, oy, oz, dx, dy, dz, hit);
      if (nextX < nextZ) {
        entered = nextX;
        nextX += strideX;
        column += stepX;
        if (column < 0 || column >= this.columns) break;
      } else {
        entered = nextZ;
        nextZ += strideZ;
        row += stepZ;
        if (row < 0 || row >= this.rows) break;
      }
      if (entered === Infinity) break;
    }
    return hit;
  }

  clear(from: Readonly<Point>, to: Readonly<Point>): boolean {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-6) return true;
    return this.ray(...from, dx / length, dy / length, dz / length, length).box === null;
  }

  private column(x: number): number {
    return Math.min(this.columns - 1, Math.max(0, Math.floor(x / CELL) + 1));
  }

  private row(z: number): number {
    return Math.min(this.rows - 1, Math.max(0, Math.floor(z / CELL) + 1));
  }
}

function crossBox(box: Box, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, hit: RayHit): void {
  let sx = ox - box.x;
  let sz = oz - box.z;
  let ex = dx;
  let ez = dz;
  if (box.yaw) {
    [sx, sz] = toLocal(box, ox, oz);
    const cos = Math.cos(box.yaw);
    const sin = Math.sin(box.yaw);
    ex = dx * cos - dz * sin;
    ez = dx * sin + dz * cos;
  }
  const sy = oy - box.y;
  let enter = 0;
  let exit = hit.distance;
  let axis = -1;
  for (let i = 0; i < 3; i++) {
    const start = i === 0 ? sx : i === 1 ? sy : sz;
    const delta = i === 0 ? ex : i === 1 ? dy : ez;
    const half = (i === 0 ? box.width : i === 1 ? box.height : box.depth) / 2;
    if (Math.abs(delta) < 1e-9) {
      if (Math.abs(start) > half) return;
      continue;
    }
    const near = (-Math.sign(delta) * half - start) / delta;
    const far = (Math.sign(delta) * half - start) / delta;
    if (near > enter) {
      enter = near;
      axis = i;
    }
    if (far < exit) exit = far;
    if (enter > exit) return;
  }
  if (enter >= hit.distance) return;
  hit.distance = enter;
  hit.box = box;
  const local = (i: number, delta: number) => (axis === i ? -Math.sign(delta) : 0);
  const [nx, nz] = toWorldDirection(box, local(0, ex), local(2, ez));
  hit.normal = [nx, axis === 1 ? -Math.sign(dy) : 0, nz];
}
