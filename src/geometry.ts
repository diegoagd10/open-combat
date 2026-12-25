export type Rect = readonly [x0: number, z0: number, x1: number, z1: number];

export type KitName = 'plaza' | 'calle' | 'luces';
export type Part = KitName | 'monte-de-piedad' | 'hotel' | 'catedral' | 'sagrario' | 'palacio-nacional' | 'ayuntamiento' | 'edificio-gemelo' | 'portales' | 'vehiculos' | 'ofrenda' | 'ruinas' | 'puente';

export type Surface = 'stone' | 'wood' | 'metal';

export interface Box {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  yaw: number;
  shade: number;
  solid: boolean;
  roof: boolean;
  outlined: boolean;
  part?: Part;
  color?: number;
  surface?: Surface;
}

export function subtract(area: Rect, holes: readonly Rect[]): Rect[] {
  let pieces: Rect[] = [area];
  for (const [hx0, hz0, hx1, hz1] of holes) {
    pieces = pieces.flatMap((piece): Rect[] => {
      const [x0, z0, x1, z1] = piece;
      if (hx0 >= x1 || hx1 <= x0 || hz0 >= z1 || hz1 <= z0) return [piece];
      const top = Math.max(z0, hz0);
      const bottom = Math.min(z1, hz1);
      const candidates: Rect[] = [
        [x0, z0, x1, top],
        [x0, bottom, x1, z1],
        [x0, top, Math.max(x0, hx0), bottom],
        [Math.min(x1, hx1), top, x1, bottom],
      ];
      return candidates.filter(([a, b, c, d]) => c - a > 1e-6 && d - b > 1e-6);
    });
  }
  return pieces;
}

export function toLocal(box: Box, x: number, z: number): [number, number] {
  const dx = x - box.x;
  const dz = z - box.z;
  const cos = Math.cos(box.yaw);
  const sin = Math.sin(box.yaw);
  return [dx * cos - dz * sin, dx * sin + dz * cos];
}

export function toWorldDirection(box: Box, x: number, z: number): [number, number] {
  const cos = Math.cos(box.yaw);
  const sin = Math.sin(box.yaw);
  return [x * cos + z * sin, -x * sin + z * cos];
}

// Solid, uninterrupted wall and slab faces. Only reject a whole object if the
// projection of its bounding box fits *inside one face*, including its depth.
type Bounds = { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } };
type Axis = 'x' | 'y' | 'z';
type Barrier = { axis: Axis; u: Axis; v: Axis; plane: number; lo: number; hi: number; bottom: number; top: number };

export class Occlusion {
  private readonly barriers: Barrier[] = [];
  private readonly eye = { x: Infinity, y: 0, z: 0 };
  private readonly nearby: Barrier[] = [];

  constructor(boxes: readonly Box[], private readonly openings: readonly Rect[]) {
    for (const b of boxes) {
      if (!b.solid || b.yaw || !b.part || b.part === 'vehiculos') continue;
      const face = (axis: Axis, u: Axis, v: Axis, width: number, height: number) => {
        const w = width / 2 - 0.12;
        const h = height / 2 - 0.12;
        this.barriers.push({ axis, u, v, plane: b[axis], lo: b[u] - w, hi: b[u] + w, bottom: b[v] - h, top: b[v] + h });
      };
      if (b.height >= 2.6 && b.width <= 1 && b.depth >= 3) face('x', 'z', 'y', b.depth, b.height);
      if (b.height >= 2.6 && b.depth <= 1 && b.width >= 3) face('z', 'x', 'y', b.width, b.height);
      if (b.height <= 0.5 && b.width >= 4 && b.depth >= 4) face('y', 'x', 'z', b.width, b.depth);
    }
  }

  update(eye: Bounds['min']): void {
    const { x, y, z } = eye;
    if (this.eye.x === x && this.eye.y === y && this.eye.z === z) return;
    this.eye.x = x;
    this.eye.y = y;
    this.eye.z = z;
    this.nearby.length = 0;
    for (const face of this.barriers) {
      const { axis, u, v, plane, lo, hi, bottom, top } = face;
      if (Math.abs(eye[axis] - plane) < 28 && eye[u] > lo - 24 && eye[u] < hi + 24 && eye[v] > bottom - 24 && eye[v] < top + 24) {
        this.nearby.push(face);
      }
    }
  }

  hidden({ min, max }: Bounds): boolean {
    const eye = this.eye;
    // The street slab is continuous at y = −0.2 except at the excavation
    // and the two stairwells. Keep any projection that touches an opening.
    const floor = -0.2;
    if ((eye.y > 0 && max.y < floor) || (eye.y < -0.4 && min.y > floor)) {
      const a = (floor - eye.y) / (min.y - eye.y);
      const b = (floor - eye.y) / (max.y - eye.y);
      const left = eye.x + Math.min((min.x - eye.x) * a, (min.x - eye.x) * b);
      const right = eye.x + Math.max((max.x - eye.x) * a, (max.x - eye.x) * b);
      const north = eye.z + Math.min((min.z - eye.z) * a, (min.z - eye.z) * b);
      const south = eye.z + Math.max((max.z - eye.z) * a, (max.z - eye.z) * b);
      if (!this.openings.some(([x0, z0, x1, z1]) =>
        right >= x0 - 0.1 && left <= x1 + 0.1 && south >= z0 - 0.1 && north <= z1 + 0.1)) return true;
    }
    for (const { axis, u, v, plane, lo, hi, bottom, top } of this.nearby) {
      const delta = plane - eye[axis];
      if (Math.abs(delta) < 0.1 || (delta > 0 ? min[axis] <= plane : max[axis] >= plane)) continue;
      const a = delta / (min[axis] - eye[axis]);
      const b = delta / (max[axis] - eye[axis]);
      if (inside(eye[u], min[u], max[u], a, b, lo, hi) && inside(eye[v], min[v], max[v], a, b, bottom, top)) return true;
    }
    return false;
  }
}

function inside(eye: number, min: number, max: number, a: number, b: number, lo: number, hi: number): boolean {
  return eye + Math.min((min - eye) * a, (min - eye) * b) > lo &&
    eye + Math.max((max - eye) * a, (max - eye) * b) < hi;
}
