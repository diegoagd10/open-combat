import * as THREE from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Confetti } from '../efectos/confeti';
import type { Particles } from '../efectos/particulas';
import type { Fighter } from './combatiente';
import { PINATA, THROW } from './datos';
import type { Figure } from './figura';
import { arc, toss, type Projectile } from './granadas';
import type { Solids } from './solidos';

import modelUrl from '../../art/modelos/pinata.glb?url';

const SCALE = 0.95;
const NEON = [0xff2f8e, 0x24e9ff, 0xffd02b, 0x9a4dff, 0x54ff7a];
const SHOWER = { colors: NEON, amount: 340, speed: 21, size: 0.1, long: 1.7, life: 4.5, fall: 1.5 };
const FLASH = { life: 0.6, size: 8.5, light: 420, color: 0xff7a3c };
const HAND_BLEND = 0.18;
const DOTS = 34;

function glowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const paint = canvas.getContext('2d')!;
  const glow = paint.createRadialGradient(128, 128, 0, 128, 128, 127);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.18, 'rgba(255,255,255,.8)');
  glow.addColorStop(0.45, 'rgba(255,255,255,.22)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  paint.fillStyle = glow;
  paint.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function ringTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const paint = canvas.getContext('2d')!;
  const ring = paint.createRadialGradient(128, 128, 0, 128, 128, 127);
  ring.addColorStop(0.45, 'rgba(255,255,255,0)');
  ring.addColorStop(0.86, 'rgba(255,255,255,.75)');
  ring.addColorStop(1, 'rgba(255,255,255,0)');
  paint.fillStyle = ring;
  paint.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

interface Shown {
  model: THREE.Object3D;
  from: THREE.Vector3;
  spin: THREE.Vector3;
  before: THREE.Vector3;
}

export class Blasts {
  readonly root = new THREE.Group();
  private model!: THREE.Object3D;
  private readonly confetti = new Confetti();
  private readonly shown = new Map<number, Shown>();
  private readonly glow: THREE.Sprite;
  private readonly heart: THREE.Sprite;
  private readonly wave: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly light = new THREE.PointLight(0xffffff, 0, 26, 1.8);
  private readonly dots: THREE.InstancedMesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private readonly landing: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private burning = Infinity;
  private clock = 0;

  constructor(
    private readonly particles: Particles,
    private readonly solids: Solids,
  ) {
    const map = glowTexture();
    const sprite = () => {
      const item = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      item.visible = false;
      item.renderOrder = 5;
      return item;
    };
    this.glow = sprite();
    this.heart = sprite();
    this.glow.material.color.set(FLASH.color);
    this.light.color.set(FLASH.color);
    const additive = () =>
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.wave = new THREE.Mesh(new THREE.RingGeometry(0, 1, 64), additive());
    this.wave.material.map = ringTexture();
    this.wave.material.color.set(PINATA.color);
    this.wave.rotation.x = -Math.PI / 2;
    this.wave.visible = false;
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), additive(), DOTS);
    this.dots.material.color.set(PINATA.color);
    this.dots.material.opacity = 0.85;
    this.dots.frustumCulled = false;
    this.dots.count = 0;
    this.landing = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 48), additive());
    this.landing.material.color.set(PINATA.color);
    this.landing.visible = false;
    this.root.add(this.confetti.mesh, this.glow, this.heart, this.wave, this.light, this.dots, this.landing);
  }

  async load(loader: GLTFLoader, done: () => void): Promise<void> {
    const { scene } = await loader.loadAsync(modelUrl);
    this.model = scene.getObjectByName('Pinata')!;
    done();
  }

  make(): THREE.Object3D {
    const holder = new THREE.Group();
    const model = this.model.clone();
    model.position.set(0, 0, 0);
    model.scale.setScalar(SCALE);
    model.traverse((item) => (item.castShadow = true));
    holder.add(model);
    return holder;
  }

  begin(): void {
    for (const { model } of this.shown.values()) model.removeFromParent();
    this.shown.clear();
    this.confetti.clear();
    this.burning = Infinity;
    this.glow.visible = this.heart.visible = this.wave.visible = this.landing.visible = false;
    this.light.intensity = 0;
    this.dots.count = 0;
  }

  thrown({ id, owner, position }: Projectile, figures: ReadonlyMap<Fighter, Figure>): void {
    const model = this.make();
    const start = new THREE.Vector3(...position);
    const from = figures.get(owner)!.release(new THREE.Vector3()).sub(start);
    if (from.length() > 1.5) from.set(0, 0, 0);
    this.root.add(model);
    const spin = new THREE.Vector3(5 + Math.random() * 4, Math.random() * 3, 4 + Math.random() * 4);
    this.shown.set(id, { model, from, spin, before: start });
  }

  burst({ id, position }: Projectile): void {
    this.shown.get(id)?.model.removeFromParent();
    this.shown.delete(id);
    const place = new THREE.Vector3(...position);
    place.y += 0.12;
    const floor = position[1] - this.solids.ray(...position, 0, -1, 0, 12).distance;
    this.confetti.throw(place, floor, SHOWER);
    this.particles.burst(place, NEON, 170, 24, floor);
    this.particles.burst(place, [0xffb35c, 0xfff0c0], 80, 15, floor);
    this.particles.puff(place, 36);
    this.burning = 0;
    this.glow.position.copy(place);
    this.heart.position.copy(place);
    this.light.position.copy(place).setY(place.y + 0.6);
    this.wave.position.set(place.x, floor + 0.06, place.z);
    this.wave.visible = true;
  }

  aim(fighter: Fighter | null): void {
    const show = fighter?.toss && fighter.toss.time <= THROW.hold && fighter.alive;
    this.dots.count = 0;
    this.landing.visible = false;
    if (!show || fighter.toss!.time < THROW.grab) return;
    const { eye, hand, look } = fighter;
    const start = this.solids.clear(eye, hand) ? hand : eye;
    const { path, normal } = arc(toss(start, look.yaw, look.pitch), this.solids, PINATA.fuse);
    const matrix = new THREE.Matrix4();
    const lengths = [0];
    for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + Math.hypot(...path[i].map((value, k) => value - path[i - 1][k])));
    const total = lengths[lengths.length - 1];
    const gap = total / DOTS;
    let at = 0;
    for (let i = 0; i < DOTS; i++) {
      const goal = (i + ((this.clock * 1.6) % 1)) * gap;
      while (at < path.length - 2 && lengths[at + 1] < goal) at++;
      const share = Math.min(1, (goal - lengths[at]) / Math.max(1e-6, lengths[at + 1] - lengths[at]));
      const [x, y, z] = path[at].map((value, k) => value + (path[at + 1][k] - value) * share);
      const size = 0.022 + 0.018 * (goal / total);
      this.dots.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(x, y, z));
    }
    this.dots.count = DOTS;
    this.dots.instanceMatrix.needsUpdate = true;
    if (!normal) return;
    const [x, y, z] = path[path.length - 1];
    const up = new THREE.Vector3(...normal);
    this.landing.position.set(x, y, z).addScaledVector(up, 0.03 - THROW.radius);
    this.landing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up);
    this.landing.scale.setScalar(1.15 + Math.sin(this.clock * 7) * 0.12);
    this.landing.visible = true;
  }

  update(projectiles: readonly Projectile[], seconds: number, share: number, camera: THREE.Vector3): void {
    this.clock += seconds;
    for (const projectile of projectiles) {
      const shown = this.shown.get(projectile.id);
      if (!shown) continue;
      const { model, from, spin, before } = shown;
      const [vx, vy, vz] = projectile.velocity;
      const back = projectile.resting ? 0 : (1 - share) / 60;
      const place = new THREE.Vector3(...projectile.position).add(new THREE.Vector3(-vx * back, -vy * back, -vz * back));
      const blend = Math.max(0, 1 - projectile.age / HAND_BLEND) ** 2;
      model.position.copy(place).addScaledVector(from, blend);
      const speed = Math.min(1, Math.hypot(vx, vy, vz) / 6);
      model.rotation.x += spin.x * speed * seconds;
      model.rotation.y += spin.y * speed * seconds;
      model.rotation.z += spin.z * speed * seconds;
      if (place.distanceTo(before) > 0.05) {
        const tail = place.clone().addScaledVector(place.clone().sub(before), -2.5);
        this.particles.beam(tail, place, PINATA.color, 0.022, 0.28);
        before.copy(place);
      }
      model.scale.setScalar(projectile.beep > 0.05 ? 1 : 1.12);
    }
    this.burn(seconds);
    this.confetti.update(seconds, camera);
  }

  private burn(seconds: number): void {
    if (this.burning >= FLASH.life) return;
    this.burning += seconds;
    const left = Math.max(0, 1 - this.burning / FLASH.life);
    this.glow.visible = this.heart.visible = this.wave.visible = left > 0;
    this.glow.material.opacity = left ** 1.5;
    this.heart.material.opacity = left ** 3;
    this.glow.scale.setScalar(FLASH.size * (1.1 - left * 0.4));
    this.heart.scale.setScalar(FLASH.size * 0.5);
    this.light.intensity = FLASH.light * left ** 2;
    this.wave.scale.setScalar(0.3 + (1 - left ** 2) * FLASH.size * 0.85);
    this.wave.material.opacity = left ** 2 * 0.8;
  }
}
