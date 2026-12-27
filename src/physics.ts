import { toLocal, toWorldDirection, type Box } from './geometry';

export const PLAYER_RADIUS = 0.35;
export const PLAYER_HEIGHT = 1.8;

const STEP_HEIGHT = 0.45;
export const GRAVITY = 18;
export const JUMP_SPEED = 6;
const MAX_STRIDE = 0.1;

export interface Body {
  x: number;
  y: number;
  z: number;
  verticalSpeed: number;
  grounded: boolean;
  height?: number;
}

export function nearby(boxes: readonly Box[], x: number, z: number, range: number): Box[] {
  return boxes.filter(
    (box) => Math.hypot(x - box.x, z - box.z) < range + Math.hypot(box.width, box.depth) / 2,
  );
}

const heightOf = (body: Body) => body.height ?? PLAYER_HEIGHT;
const bottom = (box: Box) => box.y - box.height / 2;
const top = (box: Box) => box.y + box.height / 2;

export function overlapsCircle(box: Box, x: number, z: number): boolean {
  const [lx, lz] = toLocal(box, x, z);
  const dx = Math.max(Math.abs(lx) - box.width / 2, 0);
  const dz = Math.max(Math.abs(lz) - box.depth / 2, 0);
  return Math.hypot(dx, dz) < PLAYER_RADIUS - 1e-4;
}

function pushOut(body: Body, box: Box): void {
  const [lx, lz] = toLocal(box, body.x, body.z);
  const halfWidth = box.width / 2;
  const halfDepth = box.depth / 2;
  const nearestX = Math.min(Math.max(lx, -halfWidth), halfWidth);
  const nearestZ = Math.min(Math.max(lz, -halfDepth), halfDepth);
  const dx = lx - nearestX;
  const dz = lz - nearestZ;
  const distance = Math.hypot(dx, dz);
  if (distance >= PLAYER_RADIUS) return;

  let pushX = 0;
  let pushZ = 0;
  if (distance > 0) {
    pushX = (dx / distance) * (PLAYER_RADIUS - distance);
    pushZ = (dz / distance) * (PLAYER_RADIUS - distance);
  } else if (halfWidth - Math.abs(lx) < halfDepth - Math.abs(lz)) {
    pushX = (lx < 0 ? -1 : 1) * (halfWidth - Math.abs(lx) + PLAYER_RADIUS);
  } else {
    pushZ = (lz < 0 ? -1 : 1) * (halfDepth - Math.abs(lz) + PLAYER_RADIUS);
  }
  const [worldX, worldZ] = toWorldDirection(box, pushX, pushZ);
  body.x += worldX;
  body.z += worldZ;
}

function resolveWalls(body: Body, fromX: number, fromZ: number, solids: readonly Box[]): void {
  for (let pass = 0; pass < 3; pass++) {
    for (const box of solids) {
      if (top(box) > body.y + STEP_HEIGHT && bottom(box) < body.y + heightOf(body)) {
        pushOut(body, box);
      }
    }
    closeGap(body, fromX, fromZ, solids);
  }
}

// A gap where the body does not fit is a wall. As in Godot's body_test_motion, the place is tested before the body stays in it.
// Without this, a jump takes the body into a low window and the sill then throws it out.
function closeGap(body: Body, fromX: number, fromZ: number, solids: readonly Box[]): void {
  const height = heightOf(body);
  const floor = floorBelow(body, solids);
  if (floor <= body.y || ceilingAbove(body, solids) >= floor + height - 1e-3) return;
  for (const box of solids) {
    const step = top(box) > body.y + 1e-3 && top(box) <= body.y + STEP_HEIGHT;
    const lintel = bottom(box) >= body.y + height - 1e-3 && bottom(box) < floor + height;
    // Only what it has just reached. Whoever is already inside is not moved.
    if ((step || lintel) && !overlapsCircle(box, fromX, fromZ)) pushOut(body, box);
  }
}

function floorBelow(body: Body, solids: readonly Box[]): number {
  let floor = -Infinity;
  for (const box of solids) {
    const height = top(box);
    if (height > floor && height <= body.y + STEP_HEIGHT && overlapsCircle(box, body.x, body.z)) {
      floor = height;
    }
  }
  return floor;
}

function ceilingAbove(body: Body, solids: readonly Box[]): number {
  let ceiling = Infinity;
  for (const box of solids) {
    const height = bottom(box);
    if (height < ceiling && height >= body.y + heightOf(body) - 1e-3 && overlapsCircle(box, body.x, body.z)) {
      ceiling = height;
    }
  }
  return ceiling;
}

export function canStand(body: Body, solids: readonly Box[]): boolean {
  return ceilingAbove(body, solids) >= body.y + PLAYER_HEIGHT;
}

export function jump(body: Body): void {
  if (!body.grounded) return;
  body.verticalSpeed = JUMP_SPEED;
  body.grounded = false;
}

export function move(
  body: Body,
  speedX: number,
  speedZ: number,
  seconds: number,
  solids: readonly Box[],
): void {
  const strides = Math.max(
    1,
    Math.ceil((Math.hypot(speedX, speedZ) * seconds) / MAX_STRIDE),
    Math.ceil((Math.abs(body.verticalSpeed) * seconds) / MAX_STRIDE),
  );
  const dt = seconds / strides;
  for (let i = 0; i < strides; i++) {
    const { x, z } = body;
    body.x += speedX * dt;
    body.z += speedZ * dt;
    resolveWalls(body, x, z, solids);

    const floor = floorBelow(body, solids);
    if (body.grounded && body.y - floor <= STEP_HEIGHT) {
      body.y = floor;
      body.verticalSpeed = 0;
      continue;
    }

    body.verticalSpeed -= GRAVITY * dt;
    let nextY = body.y + body.verticalSpeed * dt;
    if (body.verticalSpeed > 0) {
      const highest = ceilingAbove(body, solids) - heightOf(body);
      if (nextY > highest) {
        nextY = highest;
        body.verticalSpeed = 0;
      }
    }
    body.grounded = body.verticalSpeed <= 0 && nextY <= floor;
    body.y = body.grounded ? floor : nextY;
    if (body.grounded) body.verticalSpeed = 0;
  }
}

export function rayDistance(
  origin: readonly [number, number, number],
  direction: readonly [number, number, number],
  limit: number,
  solids: readonly Box[],
): number {
  let nearest = limit;
  for (const box of solids) {
    const [ox, oz] = toLocal(box, origin[0], origin[2]);
    const [ex, ez] = toLocal(box, origin[0] + direction[0], origin[2] + direction[2]);
    const axes = [
      [ox, ex - ox, box.width / 2],
      [origin[1] - box.y, direction[1], box.height / 2],
      [oz, ez - oz, box.depth / 2],
    ];
    let enter = 0;
    let exit = nearest;
    for (const [start, delta, half] of axes) {
      if (Math.abs(delta) < 1e-9) {
        if (Math.abs(start) > half) exit = -1;
        continue;
      }
      const a = (-half - start) / delta;
      const b = (half - start) / delta;
      enter = Math.max(enter, Math.min(a, b));
      exit = Math.min(exit, Math.max(a, b));
    }
    if (enter <= exit) nearest = Math.min(nearest, enter);
  }
  return nearest;
}
