// The big flag as a sheet of cloth in the wind. Decorative: nothing collides
// with it, so it runs on its own fixed clock and never touches the match.

export interface Wind {
  /** Mean speed in m/s. */
  speed: number;
  /** How far gusts and lulls move away from the mean, from 0 to 1. */
  gusts: number;
}

const STEP = 1 / 60;
const SUBSTEPS = 4;
const ROUNDS = 2;
const GRAVITY = 3.4;
// Air pushes on the face of the cloth and drags along it. Both are per unit of
// speed squared, already divided by the weight of the cloth and the air it moves.
const PUSH = 0.52;
const DRAG = 0.017;
const DAMPING = 0.12;

// Constraint stiffness: threads, diagonals, and folds across two cells.
const THREAD = 1;
const DIAGONAL = 0.35;
const FOLD = 0.03;

// Slow, smooth, never repeating to the eye. Between -1 and 1.
function drift(t: number, seed: number): number {
  return (Math.sin(t + seed) + Math.sin(t * 0.618 + seed * 2.3) + Math.sin(t * 1.732 + seed * 4.1)) / 3;
}

export class Cloth {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint16Array;
  readonly wind: Wind = { speed: 6.4, gusts: 0.35 };

  private readonly now: Float32Array;
  private readonly old: Float32Array;
  private readonly last: Float32Array;
  private readonly force: Float32Array;
  private readonly free: Uint8Array;
  private readonly links: Uint16Array;
  private readonly rest: Float32Array;
  private readonly grip: Float32Array;
  private clock = 0;
  private travel = 0;
  private pending = 0;

  /** The hoist runs down from the origin and the free end points to +x. */
  constructor(
    readonly width: number,
    readonly height: number,
    readonly columns = 28,
    readonly rows = 16,
  ) {
    const across = columns + 1;
    const count = across * (rows + 1);
    this.now = new Float32Array(count * 3);
    this.force = new Float32Array(count * 3);
    this.normals = new Float32Array(count * 3);
    this.positions = new Float32Array(count * 3);
    this.uvs = new Float32Array(count * 2);
    this.free = new Uint8Array(count).fill(1);
    const dx = width / columns;
    const dy = height / rows;
    for (let j = 0, i = 0; j <= rows; j++) {
      for (let k = 0; k <= columns; k++, i++) {
        const u = k / columns;
        this.now.set([k * dx * 0.96, -j * dy - 0.12 * width * u * u, 0.25 * Math.sin(u * 7) * u], i * 3);
        this.uvs.set([u, j / rows], i * 2);
      }
      // Rings along the rope hold the hoist, with loose cloth in between.
      if (j % 8 === 0 || j === rows) {
        this.free[j * across] = 0;
        this.now.set([0, -j * dy, 0], j * across * 3);
      }
    }
    this.old = this.now.slice();
    this.last = this.now.slice();

    const faces: number[] = [];
    const links: number[] = [];
    const rest: number[] = [];
    const grip: number[] = [];
    const link = (k: number, j: number, right: number, down: number, strength: number) => {
      const k1 = k + right;
      const j1 = j + down;
      if (k1 < 0 || k1 > columns || j1 > rows) return;
      links.push(j * across + k, j1 * across + k1);
      rest.push(Math.hypot(right * dx, down * dy));
      grip.push(strength);
    };
    for (let j = 0; j <= rows; j++) {
      for (let k = 0; k <= columns; k++) {
        link(k, j, 1, 0, THREAD);
        link(k, j, 0, 1, THREAD);
        link(k, j, 1, 1, DIAGONAL);
        link(k, j, -1, 1, DIAGONAL);
        link(k, j, 2, 0, FOLD);
        link(k, j, 0, 2, FOLD);
        if (k === columns || j === rows) continue;
        const a = j * across + k;
        const b = a + across;
        // Alternate the diagonal so the folds do not lean to one side.
        if ((j + k) % 2) faces.push(a, b, a + 1, a + 1, b, b + 1);
        else faces.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
    this.indices = new Uint16Array(faces);
    this.links = new Uint16Array(links);
    this.rest = new Float32Array(rest);
    this.grip = new Float32Array(grip);
    this.write(1);
  }

  /** Advances by `seconds` and refreshes `positions` and `normals`. */
  update(seconds: number): void {
    this.pending += Math.min(seconds, 0.1);
    while (this.pending >= STEP) {
      this.step();
      this.pending -= STEP;
    }
    this.write(this.pending / STEP);
  }

  /** Call it when the hoist turns about its own axis: the cloth stays where it was and follows by itself. */
  turn(angle: number): void {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (const points of [this.now, this.old, this.last]) {
      for (let i = 0; i < points.length; i += 3) {
        const x = points[i];
        const z = points[i + 2];
        points[i] = x * cos - z * sin;
        points[i + 2] = x * sin + z * cos;
      }
    }
  }

  step(): void {
    this.last.set(this.now);
    const h = STEP / SUBSTEPS;
    for (let i = 0; i < SUBSTEPS; i++) {
      this.clock += h;
      if (i % 2 === 0) this.blow(h);
      this.move(h);
      for (let n = 0; n < ROUNDS; n++) this.hold();
      this.tether();
    }
  }

  // Each triangle takes the wind at its own center, so the push changes as the
  // cloth turns. It holds for two substeps. Eddies shed by the pole ride along the flag with the wind.
  private blow(h: number): void {
    const { now, old, force, indices, clock: t } = this;
    const { speed, gusts } = this.wind;
    force.fill(0);
    const lull = drift(t * 0.55, 1.7) * 0.75 + drift(t * 1.9, 5.2) * 0.25;
    const flow = speed * (1 + gusts * lull);
    const veer = 0.22 * drift(t * 0.31, 8.4);
    const wx = flow * Math.cos(veer);
    const wz = flow * Math.sin(veer);
    this.travel += flow * 0.62 * h * 2;
    const s = this.travel;
    const swirl = flow * (0.36 + 0.1 * drift(t * 0.7, 3.3));
    for (let f = 0; f < indices.length; f += 3) {
      const a = indices[f] * 3;
      const b = indices[f + 1] * 3;
      const c = indices[f + 2] * 3;
      const x = (now[a] + now[b] + now[c]) / 3;
      const y = (now[a + 1] + now[b + 1] + now[c + 1]) / 3;
      const eddy = Math.sin((x - s) * 1.05 + y * 0.22) + 0.55 * Math.sin((x - s * 1.07) * 1.9 - y * 0.55 + 1.3)
        + 0.25 * Math.sin((x - s) * 3.3 + y * 1.4);
      const lift = 0.12 * flow * Math.sin((x - s) * 0.8 + y * 0.6 + 2);
      const rx = wx - (now[a] - old[a] + now[b] - old[b] + now[c] - old[c]) / (3 * h);
      const ry = lift - (now[a + 1] - old[a + 1] + now[b + 1] - old[b + 1] + now[c + 1] - old[c + 1]) / (3 * h);
      const rz = wz + swirl * eddy - (now[a + 2] - old[a + 2] + now[b + 2] - old[b + 2] + now[c + 2] - old[c + 2]) / (3 * h);
      const ux = now[b] - now[a], uy = now[b + 1] - now[a + 1], uz = now[b + 2] - now[a + 2];
      const vx = now[c] - now[a], vy = now[c + 1] - now[a + 1], vz = now[c + 2] - now[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const size = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= size;
      ny /= size;
      nz /= size;
      const pace = Math.sqrt(rx * rx + ry * ry + rz * rz);
      const face = PUSH * pace * (rx * nx + ry * ny + rz * nz);
      const slide = DRAG * pace;
      const fx = face * nx + slide * rx, fy = face * ny + slide * ry, fz = face * nz + slide * rz;
      force[a] += fx;
      force[a + 1] += fy;
      force[a + 2] += fz;
      force[b] += fx;
      force[b + 1] += fy;
      force[b + 2] += fz;
      force[c] += fx;
      force[c + 1] += fy;
      force[c + 2] += fz;
    }
  }

  private move(h: number): void {
    const { now, old, force, free } = this;
    const keep = 1 - DAMPING * h;
    // Six triangles meet at an inner point, so a sixth of the sum is its share.
    const hh = h * h;
    for (let i = 0, p = 0; i < free.length; i++, p += 3) {
      if (!free[i]) continue;
      for (let axis = p; axis < p + 3; axis++) {
        const pull = force[axis] / 6 - (axis === p + 1 ? GRAVITY : 0);
        const next = now[axis] + (now[axis] - old[axis]) * keep + pull * hh;
        old[axis] = now[axis];
        now[axis] = next;
      }
    }
  }

  private hold(): void {
    const { now, free, links, rest, grip } = this;
    for (let i = 0; i < rest.length; i++) {
      const m = links[i * 2];
      const n = links[i * 2 + 1];
      const weight = free[m] + free[n];
      if (!weight) continue;
      const a = m * 3;
      const b = n * 3;
      const x = now[b] - now[a], y = now[b + 1] - now[a + 1], z = now[b + 2] - now[a + 2];
      const length = Math.sqrt(x * x + y * y + z * z) || 1;
      const fix = (grip[i] * (length - rest[i])) / (length * weight);
      if (free[m]) {
        now[a] += x * fix;
        now[a + 1] += y * fix;
        now[a + 2] += z * fix;
      }
      if (free[n]) {
        now[b] -= x * fix;
        now[b + 1] -= y * fix;
        now[b + 2] -= z * fix;
      }
    }
  }

  // No point can be farther from its place on the rope than the cloth allows.
  // This stops the sheet from stretching without many more solver rounds.
  private tether(): void {
    const { now, free, columns, rows, width, height } = this;
    for (let j = 0, i = 0; j <= rows; j++) {
      const hoist = (-j * height) / rows;
      for (let k = 0; k <= columns; k++, i++) {
        if (!free[i] || !k) continue;
        const p = i * 3;
        const y = now[p + 1] - hoist;
        const length = Math.sqrt(now[p] ** 2 + y * y + now[p + 2] ** 2);
        const limit = (k * width * 1.01) / columns;
        if (length <= limit) continue;
        const share = limit / length;
        now[p] *= share;
        now[p + 1] = hoist + y * share;
        now[p + 2] *= share;
      }
    }
  }

  private write(blend: number): void {
    const { positions, normals, now, last, columns, rows } = this;
    for (let i = 0; i < now.length; i++) positions[i] = last[i] + (now[i] - last[i]) * blend;
    const across = columns + 1;
    for (let j = 0, i = 0; j <= rows; j++) {
      for (let k = 0; k <= columns; k++, i++) {
        const l = (k ? i - 1 : i) * 3, r = (k < columns ? i + 1 : i) * 3;
        const u = (j ? i - across : i) * 3, d = (j < rows ? i + across : i) * 3;
        const ax = positions[r] - positions[l], ay = positions[r + 1] - positions[l + 1], az = positions[r + 2] - positions[l + 2];
        const bx = positions[u] - positions[d], by = positions[u + 1] - positions[d + 1], bz = positions[u + 2] - positions[d + 2];
        const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx;
        const size = Math.sqrt(x * x + y * y + z * z) || 1;
        normals[i * 3] = x / size;
        normals[i * 3 + 1] = y / size;
        normals[i * 3 + 2] = z / size;
      }
    }
  }
}
