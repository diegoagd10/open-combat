import * as THREE from 'three';

interface Flake {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  axis: THREE.Vector3;
  turn: number;
  spin: number;
  size: number;
  long: number;
  age: number;
  life: number;
  floor: number;
  sway: number;
  color: THREE.Color;
}

export interface Shower {
  colors: readonly number[];
  amount: number;
  speed: number;
  size: number;
  long: number;
  life: number;
  fall: number;
}

const LIMIT = 900;
const NEAR = 1.4;

function petalGeometry(): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(1, 1, 2, 2);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    position.setZ(i, (x * x + y * y) * 0.7);
    if (y < 0) position.setX(i, x * 0.55);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export class Confetti {
  readonly mesh: THREE.InstancedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly flakes: Flake[] = [];
  private next = 0;
  private readonly fall = new Map<Flake, number>();

  constructor() {
    this.mesh = new THREE.InstancedMesh(petalGeometry(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), LIMIT);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color());
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
  }

  throw(point: THREE.Vector3, floor: number, { colors, amount, speed, size, long, life, fall }: Shower): void {
    for (let i = 0; i < amount; i++) {
      const way = new THREE.Vector3().randomDirection();
      way.y = Math.abs(way.y) * 0.9 + 0.15;
      const flake: Flake = {
        position: point.clone(),
        velocity: way.multiplyScalar(speed * (0.35 + Math.random() * 0.65)),
        axis: new THREE.Vector3().randomDirection(),
        turn: Math.random() * 6,
        spin: 4 + Math.random() * 10,
        size: size * (0.7 + Math.random() * 0.6),
        long,
        age: 0,
        life: life * (0.6 + Math.random() * 0.4),
        floor: floor + 0.015,
        sway: Math.random() * 6,
        color: new THREE.Color(colors[i % colors.length]),
      };
      const old = this.flakes[this.next];
      if (old) this.fall.delete(old);
      this.flakes[this.next] = flake;
      this.fall.set(flake, fall);
      this.next = (this.next + 1) % LIMIT;
    }
  }

  update(seconds: number, camera: THREE.Vector3): void {
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const size = new THREE.Vector3();
    let count = 0;
    for (const flake of this.flakes) {
      flake.age += seconds;
      if (flake.age >= flake.life) continue;
      const { position, velocity } = flake;
      const fall = this.fall.get(flake)!;
      const resting = position.y <= flake.floor;
      if (resting) position.y = flake.floor;
      else {
        velocity.multiplyScalar(Math.exp(-3.2 * seconds));
        velocity.y -= fall * 3.2 * seconds;
        position.addScaledVector(velocity, seconds);
        const sway = Math.min(1, flake.age) * 0.5 * seconds;
        position.x += Math.sin(flake.age * 3 + flake.sway) * sway;
        position.z += Math.cos(flake.age * 2.6 + flake.sway) * sway;
        flake.turn += flake.spin * seconds;
      }
      const shrink = Math.min(1, (flake.life - flake.age) / 0.5, Math.max(0, position.distanceTo(camera) - NEAR) / NEAR);
      turn.setFromAxisAngle(flake.axis, flake.turn);
      size.set(flake.size * shrink, flake.size * flake.long * shrink, flake.size * shrink);
      this.mesh.setMatrixAt(count, matrix.compose(position, turn, size));
      this.mesh.setColorAt(count, flake.color);
      count++;
    }
    this.mesh.count = count;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }

  clear(): void {
    this.flakes.length = this.next = 0;
    this.fall.clear();
  }
}
