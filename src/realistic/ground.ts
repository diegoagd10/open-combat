import type { Box } from '../geometry';
import props from '../../art/realistic/solids.json';

type Bounds = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];

const TOP = 9;
const structure: readonly Bounds[] = [
  [-20, -1, 30, 80, 0, 130],
  [30, 0, 45, 38, 0.15, 85], [24, 0, 75, 30, 0.15, 83], [24, 0, 61.8, 30, 0.15, 67.8], [-12, 0, 84, 38, 0.15, 85],
  [30, 0, 91, 38, 0.15, 131], [-12, 0, 91, 30, 0.15, 92], [52, 0, 30, 80, 0.15, 130],
  [0, 0, 46, 24, TOP, 84], [24, 0, 46, 30, TOP, 61.8], [24, 0, 67.8, 30, TOP, 75.2], [24, 0, 82.9, 30, TOP, 84],
  [29.5, 0, 61.8, 30, TOP, 63], [29.5, 0, 66, 30, TOP, 67.8], [29.5, 0, 75.2, 30, TOP, 76], [29.5, 0, 78.5, 30, TOP, 82.9],
  [24.8, 0, 76.3, 25.7, 1.26, 81.7], [24, 0, 61.8, 24.6, TOP, 67.8],
  [0, 0, 92, 30, TOP, 130],
  [24, 3.6, 46, 36, TOP, 84], [30, 3.6, 92, 36, TOP, 130],
  [30, 0, 45, 66, TOP, 46], [30, 0, 112, 66, TOP, 113], [66, 0, 40, 67, TOP, 120], [5, 0, 84, 6, TOP, 92],
];

function solid([x0, y0, z0, x1, y1, z1]: Bounds): Box {
  return {
    x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, width: x1 - x0, height: y1 - y0, depth: z1 - z0,
    yaw: 0, shade: 1, solid: true, roof: false, outlined: false,
  };
}

export const solidBoxes = (): Box[] => [...structure, ...(props as unknown as Bounds[])].map(solid);
