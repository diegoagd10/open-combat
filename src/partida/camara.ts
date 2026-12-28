import * as THREE from 'three';
import { CROUCH_DROP, VIEW } from './datos';
import type { Solids } from './solidos';

const WALL = 0.25;
const EDGE = 0.09;
const CORNERS = [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const NEAREST = 0.45;
const LEAVE = 0.6;
const RETURN = 0.85;
const CALM = 1;
const AHEAD = 0.25;
const SLIDE = 3;

export interface Stance {
  distance: number;
  shoulder: number;
  lens: number;
}

export function mix(from: Stance, to: Stance, share: number): Stance {
  const between = (key: keyof Stance) => from[key] + (to[key] - from[key]) * share;
  return { distance: between('distance'), shoulder: between('shoulder'), lens: between('lens') };
}

// Camera behind the shoulder. The measurements are in VIEW, in datos.ts.
export class ShoulderCamera {
  readonly eye = new THREE.Vector3();
  // Where the eyes are before moving to the shoulder.
  private readonly base = new THREE.Vector3();
  private crouch = 0;
  private run = 0;
  private offset = 0;
  private distance = 0;
  private left = false;
  private room = 0;
  private readonly last = new THREE.Vector3();
  private readonly pace = new THREE.Vector3();
  private fresh = true;

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly solids: Solids,
  ) {}

  // It moves back a little while sprinting. `aim` goes from 0 to 1.
  stance(sprinting: boolean, aim: number, aimed: Stance, seconds: number): Stance {
    this.run = THREE.MathUtils.damp(this.run, sprinting ? 1 : 0, 5, seconds);
    return mix(mix(VIEW.walk, VIEW.sprint, this.run), aimed, aim * aim * (3 - 2 * aim));
  }

  // Eye height, which goes down gradually when crouching.
  look(place: THREE.Vector3, yaw: number, pitch: number, crouched: boolean, seconds: number): void {
    this.crouch = THREE.MathUtils.damp(this.crouch, crouched ? CROUCH_DROP : 0, 14, seconds);
    this.camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (!this.fresh && seconds > 0) this.pace.subVectors(place, this.last).divideScalar(seconds).setY(0);
    this.last.copy(place);
    this.fresh = false;
    this.eye.set(place.x, place.y + VIEW.height - this.crouch, place.z);
    this.base.copy(this.eye);
  }

  // Where this camera would be if it looked elsewhere, without moving it. With `scoped` it is at the eyes.
  turned(yaw: number, pitch: number, scoped: boolean): { origin: THREE.Vector3; way: THREE.Vector3 } {
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
    const away = scoped ? new THREE.Vector3() : new THREE.Vector3(this.offset, 0, this.distance);
    return { origin: away.applyQuaternion(turn).add(this.base), way: new THREE.Vector3(0, 0, -1).applyQuaternion(turn) };
  }

  // Starts again in another place, without sliding from the previous one.
  cut(): void {
    this.offset = 0;
    this.distance = 0;
    this.left = false;
    this.room = 0;
    this.pace.set(0, 0, 0);
    this.fresh = true;
  }

  // Returns whether the camera ends up so close that the character is better hidden.
  follow({ distance, shoulder }: Stance, seconds: number): boolean {
    const { camera, eye } = this;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const back = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
    if (shoulder > 0) {
      const free = this.reach(right, up, back, shoulder);
      const other = this.reach(right.clone().negate(), up, back, shoulder);
      const next = this.soon(right, up, back, shoulder);
      // With a wall on the right it moves to the other shoulder, so the back does not cover the crosshair.
      // It returns after having space for a while, so it does not jump at every column.
      this.room = Math.min(free, next) > shoulder * RETURN ? this.room + seconds : 0;
      if (Math.min(free, next) < shoulder * LEAVE && other > Math.min(free, next)) this.left = true;
      else if (this.room >= CALM) this.left = false;
      const goal = this.left ? -other : Math.min(free, next);
      const slide = THREE.MathUtils.damp(this.offset, goal, 12, seconds) - this.offset;
      this.offset += THREE.MathUtils.clamp(slide, -SLIDE * seconds, SLIDE * seconds);
      this.offset = THREE.MathUtils.clamp(this.offset, -other, free);
    } else this.offset = 0;
    eye.addScaledVector(right, this.offset);

    const free = this.reach(back, right, up, distance);
    // It moves closer at once so it does not cross a wall, and moves away slowly.
    this.distance = this.distance ? Math.min(free, THREE.MathUtils.damp(this.distance, free, 9, seconds)) : free;
    camera.position.copy(eye).addScaledVector(back, this.distance);
    return this.distance < NEAREST;
  }

  // Space on the right at the place it is about to reach, to move before running into a wall.
  private soon(right: THREE.Vector3, up: THREE.Vector3, back: THREE.Vector3, shoulder: number): number {
    const step = this.pace.length() * AHEAD;
    if (step < 0.05 || step > 3) return shoulder;
    const way = this.pace.clone().normalize();
    const { x, y, z } = this.eye;
    const clear = Math.max(0, this.solids.ray(x, y, z, way.x, way.y, way.z, step + WALL).distance - WALL);
    this.eye.addScaledVector(way, clear);
    const free = this.reach(right, up, back, shoulder);
    this.eye.set(x, y, z);
    return free;
  }

  // Free space from the eyes, also for the corners of the image.
  private reach(way: THREE.Vector3, across: THREE.Vector3, along: THREE.Vector3, limit: number): number {
    let free = limit + WALL;
    for (const [a, b] of CORNERS) {
      const from = this.eye.clone().addScaledVector(across, a * EDGE).addScaledVector(along, b * EDGE);
      free = Math.min(free, this.solids.ray(from.x, from.y, from.z, way.x, way.y, way.z, free).distance);
    }
    return Math.max(0, free - WALL);
  }
}
