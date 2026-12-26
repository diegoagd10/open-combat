import type { Box } from '../geometry';
import { PLAYER_HEIGHT, move, overlapsCircle, type Body } from '../physics';
import type { Solids } from './solidos';

export const CELL = 0.5;
const CLIMB = 0.62;
const DROP = 3.2;
const NUDGE = 0.2;
const WALK = 4.3;
const HEADER = 3;

// Eight directions. The opposite of i is i ^ 1.
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]] as const;

const top = (box: Box) => box.y + box.height / 2;
const bottom = (box: Box) => box.y - box.height / 2;

export function mapSignature(boxes: readonly Box[]): number {
  let hash = 2166136261;
  for (const { x, y, z, width, height, depth, yaw } of boxes) {
    for (const value of [x, y, z, width, height, depth, yaw]) hash = Math.imul(hash ^ Math.round(value * 1000), 16777619);
  }
  return hash | 0;
}

export class Routes {
  private readonly links: Int32Array;
  private readonly start: Int32Array;
  private readonly room: Uint8Array;

  constructor(
    readonly columns: number,
    readonly cell: Int32Array,
    readonly x: Float32Array,
    readonly y: Float32Array,
    readonly z: Float32Array,
    mask: Uint8Array,
  ) {
    const rows = Math.max(0, ...[cell.at(-1) ?? 0]) / columns;
    this.start = new Int32Array((Math.floor(rows) + 2) * columns + 1).fill(-1);
    for (let i = cell.length - 1; i >= 0; i--) this.start[cell[i]] = i;
    this.links = new Int32Array(cell.length * 8).fill(-1);
    this.room = new Uint8Array(cell.length);
    for (let i = 0; i < cell.length; i++) {
      for (let k = 0; k < 8; k++) {
        if (!(mask[i] & (1 << k))) continue;
        this.links[i * 8 + k] = this.neighbor(i, k);
        this.room[i]++;
      }
    }
  }

  get size(): number {
    return this.cell.length;
  }

  // The highest floor that can be reached on foot from the node.
  neighbor(node: number, direction: number): number {
    const [dx, dz] = STEPS[direction];
    const column = (this.cell[node] % this.columns) + dx;
    if (column < 0 || column >= this.columns) return -1;
    const cell = this.cell[node] + dx + dz * this.columns;
    let best = -1;
    for (let i = this.start[cell] ?? -1; i >= 0 && this.cell[i] === cell; i++) {
      if (this.y[i] <= this.y[node] + CLIMB && this.y[i] >= this.y[node] - DROP && (best < 0 || this.y[i] > this.y[best])) best = i;
    }
    return best;
  }

  link(node: number, direction: number): number {
    return this.links[node * 8 + direction];
  }

  // A node with all eight exits has space around it.
  open(node: number): boolean {
    return this.room[node] === 8;
  }

  nearest(x: number, y: number, z: number, reach = 3): number {
    const column = Math.floor(x / CELL);
    const row = Math.floor(z / CELL);
    let best = -1;
    let least = Infinity;
    for (let ring = 0; ring <= reach / CELL; ring++) {
      for (let j = -ring; j <= ring; j++) {
        for (let i = -ring; i <= ring; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== ring || column + i < 0 || column + i >= this.columns) continue;
          const cell = (row + j) * this.columns + column + i;
          for (let k = this.start[cell] ?? -1; k >= 0 && this.cell[k] === cell; k++) {
            const distance = Math.hypot(this.x[k] - x, (this.y[k] - y) * 3, this.z[k] - z);
            if (distance < least) {
              least = distance;
              best = k;
            }
          }
        }
      }
      if (best >= 0 && ring * CELL > least) break;
    }
    return best;
  }

  // Is it possible to go in a straight line between two points without leaving the nodes?
  straight(from: number, to: number): boolean {
    const length = Math.hypot(this.x[to] - this.x[from], this.z[to] - this.z[from]);
    let node = from;
    for (let guard = 0; node !== to && guard < 80; guard++) {
      let best = -1;
      let least = Infinity;
      for (let k = 0; k < 8; k++) {
        const next = this.links[node * 8 + k];
        if (next < 0) continue;
        const left = Math.hypot(this.x[to] - this.x[next], this.z[to] - this.z[next]);
        const off =
          Math.abs(
            (this.x[next] - this.x[from]) * (this.z[to] - this.z[from]) - (this.z[next] - this.z[from]) * (this.x[to] - this.x[from]),
          ) / (length || 1);
        if (off < 0.4 && left < least) {
          least = left;
          best = next;
        }
      }
      if (best < 0 || least >= Math.hypot(this.x[to] - this.x[node], this.z[to] - this.z[node])) return false;
      if (Math.abs(this.y[best] - this.y[node]) > 0.05 && !this.open(best)) return false;
      node = best;
    }
    return node === to;
  }

  encode(signature: number): Uint8Array {
    const { size } = this;
    const bytes = new Uint8Array(HEADER * 4 + size * 9);
    new Int32Array(bytes.buffer, 0, HEADER).set([signature, this.columns, size]);
    const view = new DataView(bytes.buffer);
    // Each field is stored together so the server's compression shrinks it more.
    for (let i = 0; i < size; i++) {
      let mask = 0;
      for (let k = 0; k < 8; k++) if (this.links[i * 8 + k] >= 0) mask |= 1 << k;
      const base = HEADER * 4;
      const cell = this.cell[i];
      view.setInt32(base + i * 4, cell - (i ? this.cell[i - 1] : 0), true);
      view.setInt16(base + size * 4 + i * 2, Math.round(this.y[i] * 100), true);
      view.setInt8(base + size * 6 + i, Math.round((this.x[i] - ((cell % this.columns) + 0.5) * CELL) * 100));
      view.setInt8(base + size * 7 + i, Math.round((this.z[i] - (Math.floor(cell / this.columns) + 0.5) * CELL) * 100));
      view.setUint8(base + size * 8 + i, mask);
    }
    return bytes;
  }

  static decode(buffer: ArrayBuffer): { routes: Routes; signature: number } {
    const view = new DataView(buffer);
    const [signature, columns, size] = [0, 4, 8].map((at) => view.getInt32(at, true));
    const cell = new Int32Array(size);
    const [x, y, z] = [0, 1, 2].map(() => new Float32Array(size));
    const base = HEADER * 4;
    let previous = 0;
    for (let i = 0; i < size; i++) {
      previous += view.getInt32(base + i * 4, true);
      cell[i] = previous;
      y[i] = view.getInt16(base + size * 4 + i * 2, true) / 100;
      x[i] = ((previous % columns) + 0.5) * CELL + view.getInt8(base + size * 6 + i) / 100;
      z[i] = (Math.floor(previous / columns) + 0.5) * CELL + view.getInt8(base + size * 7 + i) / 100;
    }
    return { routes: new Routes(columns, cell, x, y, z, new Uint8Array(buffer, base + size * 8, size)), signature };
  }

  // Walks the map with the same physics as the game. It takes a while, so the result is saved to a file.
  static build(solids: Solids, width: number, depth: number, from: Body): Routes {
    const columns = Math.round(width / CELL);
    const rows = Math.round(depth / CELL);
    const nodes: { cell: number; x: number; y: number; z: number }[] = [];
    const around: Box[][] = [];
    const nudges = [0, NUDGE / 2, NUDGE].flatMap((r) => (r ? [[r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]]));
    const fits = (boxes: Box[], x: number, y: number, z: number) =>
      !boxes.some((box) => {
        if (!overlapsCircle(box, x, z)) return false;
        const height = top(box);
        return height > y + 1e-3 && bottom(box) < y + PLAYER_HEIGHT;
      });
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const cx = (column + 0.5) * CELL;
        const cz = (row + 0.5) * CELL;
        const boxes = solids.near(cx, cz, 1.2);
        around.push(boxes);
        const heights = new Set<number>();
        for (const [ox, oz] of nudges) {
          const under = boxes.filter((box) => overlapsCircle(box, cx + ox, cz + oz)).map(top);
          for (const height of [...new Set(under)].sort((a, b) => a - b)) {
            if ([...heights].some((other) => Math.abs(other - height) < 0.3)) continue;
            if (!fits(boxes, cx + ox, height, cz + oz)) continue;
            heights.add(height);
            nodes.push({ cell: row * columns + column, x: cx + ox, y: height, z: cz + oz });
          }
        }
      }
    }
    nodes.sort((a, b) => a.cell - b.cell || a.y - b.y);
    const pack = (list: typeof nodes, mask: Uint8Array) =>
      new Routes(
        columns,
        Int32Array.from(list, ({ cell }) => cell),
        Float32Array.from(list, ({ x }) => x),
        Float32Array.from(list, ({ y }) => y),
        Float32Array.from(list, ({ z }) => z),
        mask,
      );
    const draft = pack(nodes, new Uint8Array(nodes.length));

    const walks = (a: number, b: number): boolean => {
      const goal = nodes[b];
      const boxes = around[nodes[a].cell].concat(around[goal.cell]);
      const body: Body = { x: nodes[a].x, y: nodes[a].y, z: nodes[a].z, verticalSpeed: 0, grounded: true };
      for (let step = 0; step < 40; step++) {
        const dx = goal.x - body.x;
        const dz = goal.z - body.z;
        const left = Math.hypot(dx, dz);
        const speed = left < 0.03 ? 0 : Math.min(WALK, left * 60);
        if (!speed && body.grounded) return Math.abs(body.y - goal.y) < 0.02;
        move(body, left ? (dx / left) * speed : 0, left ? (dz / left) * speed : 0, 1 / 60, boxes);
      }
      return false;
    };
    const mask = new Uint8Array(nodes.length);
    const reached = new Uint8Array(nodes.length);
    const first = draft.nearest(from.x, from.y, from.z);
    const queue = [first];
    const back: number[][] = nodes.map(() => []);
    reached[first] = 1;
    while (queue.length) {
      const node = queue.pop()!;
      for (let k = 0; k < 8; k++) {
        const next = draft.neighbor(node, k);
        if (next < 0 || !walks(node, next)) continue;
        mask[node] |= 1 << k;
        back[next].push(node);
        if (reached[next]) continue;
        reached[next] = 1;
        queue.push(next);
      }
    }
    // Remove the places that can be fallen into but not returned from.
    const kept = new Uint8Array(nodes.length);
    kept[first] = 1;
    queue.push(first);
    while (queue.length) {
      for (const previous of back[queue.pop()!]) {
        if (kept[previous]) continue;
        kept[previous] = 1;
        queue.push(previous);
      }
    }
    for (let i = 0; i < nodes.length; i++) {
      for (let k = 0; k < 8; k++) if (mask[i] & (1 << k) && !kept[draft.neighbor(i, k)]) mask[i] &= ~(1 << k);
    }
    const routes = pack(nodes.filter((_, i) => kept[i]), mask.filter((_, i) => kept[i]));
    // Removing nodes can change which neighbor is the highest. Those links were never checked, so they are dropped.
    const indices = nodes.flatMap((_, i) => (kept[i] ? [i] : []));
    for (let i = 0; i < routes.size; i++) {
      for (let k = 0; k < 8; k++) {
        const next = routes.links[i * 8 + k];
        if (next >= 0 && indices[next] !== draft.neighbor(indices[i], k)) routes.links[i * 8 + k] = -1;
      }
    }
    return routes;
  }
}

export interface Path {
  nodes: Int32Array;
  length: number;
}

// Searches one route at a time and in parts, to stay within the time of each frame.
export class PathFinder {
  private readonly cost: Float32Array;
  private readonly from: Int32Array;
  private readonly round: Int32Array;
  private readonly heap: number[] = [];
  private readonly keys: number[] = [];
  private current = 0;
  private job: { start: number; goal: number; done: (path: Path | null) => void } | null = null;
  private readonly waiting = new Map<unknown, NonNullable<PathFinder['job']>>();

  constructor(private readonly routes: Routes) {
    this.cost = new Float32Array(routes.size);
    this.from = new Int32Array(routes.size);
    this.round = new Int32Array(routes.size);
  }

  request(owner: unknown, start: number, goal: number, done: (path: Path | null) => void): void {
    this.waiting.delete(owner);
    this.waiting.set(owner, { start, goal, done });
  }

  clear(): void {
    this.waiting.clear();
    this.job = null;
  }

  work(limit: number): void {
    for (let spent = 0; spent < limit; ) {
      if (!this.job) {
        const next = this.waiting.entries().next();
        if (next.done) return;
        this.waiting.delete(next.value[0]);
        this.begin(next.value[1]);
      }
      spent += this.advance(limit - spent);
    }
  }

  private begin(job: NonNullable<PathFinder['job']>): void {
    this.job = job;
    this.current++;
    this.heap.length = this.keys.length = 0;
    if (job.start < 0 || job.goal < 0) return;
    this.cost[job.start] = 0;
    this.from[job.start] = -1;
    this.round[job.start] = this.current;
    this.push(job.start, this.guess(job.start));
  }

  private advance(limit: number): number {
    const { routes } = this;
    const { goal, done } = this.job!;
    for (let count = 1; count <= limit; count++) {
      const key = this.keys[0];
      const node = this.pop();
      if (node < 0) {
        this.job = null;
        done(null);
        return count;
      }
      if (node === goal) {
        this.job = null;
        done(this.trace(goal));
        return count;
      }
      if (key > this.cost[node] + this.guess(node) + 1e-3) continue;
      for (let k = 0; k < 8; k++) {
        const next = routes.link(node, k);
        if (next < 0) continue;
        const cost = this.cost[node] + (k < 4 ? 1 : Math.SQRT2) * CELL * (routes.open(next) ? 1 : 1.6);
        if (this.round[next] === this.current && this.cost[next] <= cost) continue;
        this.round[next] = this.current;
        this.cost[next] = cost;
        this.from[next] = node;
        this.push(next, cost + this.guess(next));
      }
    }
    return limit;
  }

  private guess(node: number): number {
    const { x, y, z } = this.routes;
    const { goal } = this.job!;
    return Math.hypot(x[node] - x[goal], (y[node] - y[goal]) * 1.4, z[node] - z[goal]) * 1.05;
  }

  private trace(goal: number): Path {
    const nodes: number[] = [];
    for (let node = goal; node >= 0; node = this.from[node]) nodes.push(node);
    return { nodes: Int32Array.from(nodes.reverse()), length: this.cost[goal] };
  }

  private push(node: number, key: number): void {
    const { heap, keys } = this;
    let i = heap.length;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (keys[parent] <= key) break;
      heap[i] = heap[parent];
      keys[i] = keys[parent];
      i = parent;
    }
    heap[i] = node;
    keys[i] = key;
  }

  private pop(): number {
    const { heap, keys } = this;
    if (!heap.length) return -1;
    const first = heap[0];
    const node = heap.pop()!;
    const key = keys.pop()!;
    const size = heap.length;
    if (!size) return first;
    let i = 0;
    for (;;) {
      let child = i * 2 + 1;
      if (child >= size) break;
      if (child + 1 < size && keys[child + 1] < keys[child]) child++;
      if (keys[child] >= key) break;
      heap[i] = heap[child];
      keys[i] = keys[child];
      i = child;
    }
    heap[i] = node;
    keys[i] = key;
    return first;
  }
}

