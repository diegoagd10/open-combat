import type { Fighter } from './combatiente';
import { BLAST, DAZZLE, SMOKE, THROW, type GrenadeName } from './datos';
import type { Point, Solids } from './solidos';

export interface Flight {
  position: Point;
  velocity: Point;
  resting: boolean;
}

export interface Projectile extends Flight {
  id: number;
  kind: GrenadeName;
  owner: Fighter;
  age: number;
  beep: number;
}

export interface Cloud {
  id: number;
  center: Point;
  floor: number;
  age: number;
}

const RADIANS = Math.PI / 180;
const SLOW = 1.1;
const ROLL = 4.5;
const FLAT = 0.7;

export function toss(origin: Point, yaw: number, pitch: number, power = 1): Flight {
  const rise = Math.min(1.45, pitch + THROW.lift * RADIANS * Math.cos(pitch));
  const speed = THROW.speed * power;
  return {
    position: [...origin],
    velocity: [-Math.sin(yaw) * Math.cos(rise) * speed, Math.sin(rise) * speed, -Math.cos(yaw) * Math.cos(rise) * speed],
    resting: false,
  };
}

export function fly(flight: Flight, seconds: number, solids: Solids): { normal: Point; speed: number } | null {
  if (flight.resting) return null;
  const { position, velocity } = flight;
  velocity[1] -= THROW.gravity * seconds;
  const speed = Math.hypot(...velocity);
  const step = speed * seconds;
  if (step < 1e-6) return null;
  const way: Point = [velocity[0] / speed, velocity[1] / speed, velocity[2] / speed];
  const hit = solids.ray(...position, ...way, step + THROW.radius);
  if (!hit.box) {
    for (const i of [0, 1, 2] as const) position[i] += way[i] * step;
    return null;
  }
  const { normal } = hit;
  const facing = -(way[0] * normal[0] + way[1] * normal[1] + way[2] * normal[2]);
  const travel = Math.max(0, hit.distance - THROW.radius);
  const back = Math.max(0, THROW.radius - Math.max(0, facing) * (hit.distance - travel));
  const into = velocity[0] * normal[0] + velocity[1] * normal[1] + velocity[2] * normal[2];
  const soft = -into < SLOW;
  const kept = soft ? Math.exp(-ROLL * seconds) : THROW.grip;
  for (const i of [0, 1, 2] as const) {
    position[i] += way[i] * travel + normal[i] * back;
    const along = velocity[i] - into * normal[i];
    velocity[i] = along * kept - (soft ? 0 : into * THROW.bounce * normal[i]);
  }
  if (normal[1] > FLAT && soft && Math.hypot(velocity[0], velocity[2]) < 0.35) {
    flight.resting = true;
    velocity.fill(0);
  }
  return { normal, speed: soft ? 0 : -into };
}

export function arc(flight: Flight, solids: Solids, longest: number): { path: Point[]; normal: Point | null } {
  const path: Point[] = [[...flight.position]];
  for (let time = 0; time < longest; time += 1 / 60) {
    const bounce = fly(flight, 1 / 60, solids);
    path.push([...flight.position]);
    if (bounce) return { path, normal: bounce.normal };
  }
  return { path, normal: null };
}

export function solveLob(from: Point, target: Point, fuse: number, solids: Solids): { pitch: number; power: number; miss: number } {
  const yaw = Math.atan2(-(target[0] - from[0]), -(target[2] - from[2]));
  let best = { pitch: 0, power: 1, miss: Infinity };
  for (const power of [1, 0.8, 0.62]) {
    for (let degrees = -15; degrees <= 45; degrees += 6) {
      const pitch = degrees * RADIANS;
      const flight = toss(from, yaw, pitch, power);
      for (let time = 0; time < fuse && !flight.resting; time += 1 / 30) fly(flight, 1 / 30, solids);
      const miss = Math.hypot(...flight.position.map((value, i) => value - target[i]));
      if (miss < best.miss) best = { pitch, power, miss };
    }
  }
  return best;
}

export function reachTo(from: Point, { body, head }: Fighter): number {
  const y = Math.min(head[1], Math.max(body.y + 0.1, from[1]));
  return Math.hypot(body.x - from[0], y - from[1], body.z - from[2]);
}

export function exposed(from: Point, fighter: Fighter, solids: Solids): boolean {
  const source: Point = [from[0], from[1] + 0.2, from[2]];
  const { x, y, z } = fighter.body;
  return solids.clear(source, fighter.chest) || solids.clear(source, fighter.head) || solids.clear(source, [x, y + 0.5, z]);
}

export function blastDamage(distance: number): number {
  if (distance <= BLAST.lethal) return 200;
  if (distance >= BLAST.reach) return 0;
  const share = (distance - BLAST.lethal) / (BLAST.reach - BLAST.lethal);
  return BLAST.strongest + (BLAST.weakest - BLAST.strongest) * share;
}

export function dazzleTime(from: Point, { eye, look }: Fighter): number {
  const [dx, dy, dz] = [from[0] - eye[0], from[1] - eye[1], from[2] - eye[2]];
  const distance = Math.hypot(dx, dy, dz);
  if (distance > DAZZLE.reach) return 0;
  const front = (-dx * Math.sin(look.yaw) - dz * Math.cos(look.yaw)) / Math.max(0.01, Math.hypot(dx, dz));
  const facing = Math.min(1, Math.max(DAZZLE.behind, 0.45 + front * 0.8));
  const seconds = DAZZLE.longest * facing * (1 - 0.45 * (distance / DAZZLE.reach));
  return seconds < DAZZLE.least ? 0 : seconds;
}

export const cloudEnds = SMOKE.grow + SMOKE.lasts + SMOKE.fade;

export function cloudRadius({ age }: Cloud): number {
  const share = Math.min(1, age / SMOKE.grow);
  return SMOKE.radius * (1 - (1 - share) ** 3);
}

export function cloudDensity({ age }: Cloud): number {
  return Math.min(1, age / 0.4, Math.max(0, (cloudEnds - age) / SMOKE.fade));
}

export function smokeAt(clouds: readonly Cloud[], [x, y, z]: Point): number {
  let most = 0;
  for (const cloud of clouds) {
    const radius = cloudRadius(cloud);
    const distance = Math.hypot(x - cloud.center[0], y - cloud.center[1], z - cloud.center[2]);
    most = Math.max(most, Math.min(1, Math.max(0, (radius - distance) / 1.1)) * cloudDensity(cloud));
  }
  return most;
}

export function smoked(clouds: readonly Cloud[], from: Point, to: Point): boolean {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  if (!clouds.length || length < 1e-6) return false;
  const way = from.map((value, i) => (to[i] - value) / length) as Point;
  let thickness = 0;
  for (const cloud of clouds) {
    if (cloudDensity(cloud) < 0.5) continue;
    const { center } = cloud;
    const radius = cloudRadius(cloud);
    const middle = way.reduce((sum, value, i) => sum + value * (center[i] - from[i]), 0);
    const gap = center.reduce((sum, value, i) => sum + (value - from[i]) ** 2, 0) - middle * middle;
    if (gap >= radius * radius) continue;
    const half = Math.sqrt(radius * radius - gap);
    thickness += Math.max(0, Math.min(length, middle + half) - Math.max(0, middle - half));
  }
  return thickness > SMOKE.thickness;
}
