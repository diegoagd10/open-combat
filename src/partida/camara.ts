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

// Cámara detrás del hombro. Las medidas están en VIEW, en datos.ts.
export class ShoulderCamera {
  readonly eye = new THREE.Vector3();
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

  // Al correr se aleja un poco. `aim` va de 0 a 1.
  stance(sprinting: boolean, aim: number, aimed: Stance, seconds: number): Stance {
    this.run = THREE.MathUtils.damp(this.run, sprinting ? 1 : 0, 5, seconds);
    return mix(mix(VIEW.walk, VIEW.sprint, this.run), aimed, aim * aim * (3 - 2 * aim));
  }

  // Altura de los ojos, que baja poco a poco al agacharse.
  look(place: THREE.Vector3, yaw: number, pitch: number, crouched: boolean, seconds: number): void {
    this.crouch = THREE.MathUtils.damp(this.crouch, crouched ? CROUCH_DROP : 0, 14, seconds);
    this.camera.rotation.set(pitch, yaw, 0, 'YXZ');
    if (!this.fresh && seconds > 0) this.pace.subVectors(place, this.last).divideScalar(seconds).setY(0);
    this.last.copy(place);
    this.fresh = false;
    this.eye.set(place.x, place.y + VIEW.height - this.crouch, place.z);
  }

  // Empieza de nuevo en otro lugar, sin deslizarse desde el anterior.
  cut(): void {
    this.offset = 0;
    this.distance = 0;
    this.left = false;
    this.room = 0;
    this.pace.set(0, 0, 0);
    this.fresh = true;
  }

  // Devuelve si la cámara queda tan cerca que conviene ocultar al personaje.
  follow({ distance, shoulder }: Stance, seconds: number): boolean {
    const { camera, eye } = this;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const back = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
    if (shoulder > 0) {
      const free = this.reach(right, up, back, shoulder);
      const other = this.reach(right.clone().negate(), up, back, shoulder);
      const next = this.soon(right, up, back, shoulder);
      // Con un muro a la derecha pasa al otro hombro, para que la espalda no tape la mira.
      // Regresa cuando lleva un rato con espacio, para no brincar en cada columna.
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
    // Se acerca de golpe para no cruzar un muro, y se aleja con calma.
    this.distance = this.distance ? Math.min(free, THREE.MathUtils.damp(this.distance, free, 9, seconds)) : free;
    camera.position.copy(eye).addScaledVector(back, this.distance);
    return this.distance < NEAREST;
  }

  // Espacio a la derecha en el lugar al que está por llegar, para moverse antes de topar con un muro.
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

  // Espacio libre desde los ojos, también para las esquinas de la imagen.
  private reach(way: THREE.Vector3, across: THREE.Vector3, along: THREE.Vector3, limit: number): number {
    let free = limit + WALL;
    for (const [a, b] of CORNERS) {
      const from = this.eye.clone().addScaledVector(across, a * EDGE).addScaledVector(along, b * EDGE);
      free = Math.min(free, this.solids.ray(from.x, from.y, from.z, way.x, way.y, way.z, free).distance);
    }
    return Math.max(0, free - WALL);
  }
}
