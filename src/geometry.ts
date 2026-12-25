export type Rect = readonly [x0: number, z0: number, x1: number, z1: number];

export type Part = 'monte-de-piedad' | 'hotel' | 'catedral' | 'sagrario' | 'palacio-nacional' | 'ayuntamiento' | 'edificio-gemelo' | 'portales' | 'vehiculos' | 'ofrenda';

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
