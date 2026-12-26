import * as THREE from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Confetti, type Shower } from '../efectos/confeti';
import { Smoke } from '../efectos/humo';
import type { Particles } from '../efectos/particulas';
import type { Fighter } from './combatiente';
import { GRENADES, SMOKE, THROW, type GrenadeName } from './datos';
import type { Figure } from './figura';
import { arc, cloudDensity, cloudRadius, toss, type Projectile } from './granadas';
import type { Match } from './partida';
import type { Solids } from './solidos';

import modelsUrl from '../../art/modelos/granadas.glb?url';

const NODES: Record<GrenadeName, string> = { pinata: 'Pinata', copal: 'Copal', cempasuchil: 'Cempasuchil' };
const SCALE: Record<GrenadeName, number> = { pinata: 0.95, copal: 1.05, cempasuchil: 1.1 };
const NEON = [0xff2f8e, 0x24e9ff, 0xffd02b, 0x9a4dff, 0x54ff7a];
const PETALS = [0xff7a00, 0xff9a0a, 0xffbf1f, 0xff6200];
const SHOWERS: Record<GrenadeName, Shower> = {
  pinata: { colors: NEON, amount: 340, speed: 21, size: 0.1, long: 1.7, life: 4.5, fall: 1.5 },
  copal: { colors: [0xff8a3c], amount: 0, speed: 0, size: 0, long: 1, life: 0, fall: 0 },
  cempasuchil: { colors: PETALS, amount: 260, speed: 17, size: 0.12, long: 1.35, life: 5, fall: 0.9 },
};
const HAND_BLEND = 0.18;
const DOTS = 34;

interface Flash {
  age: number;
  life: number;
  size: number;
  light: number;
  color: number;
}

const FLASHES: Record<GrenadeName, Flash> = {
  pinata: { age: 0, life: 0.6, size: 8.5, light: 420, color: 0xff7a3c },
  copal: { age: 0, life: 0.35, size: 1.4, light: 14, color: 0xff8a3c },
  cempasuchil: { age: 0, life: 0.75, size: 12, light: 600, color: 0xffd27a },
};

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
  private readonly models = {} as Record<GrenadeName, THREE.Object3D>;
  private readonly confetti = new Confetti();
  private readonly smoke: Smoke;
  private readonly shown = new Map<number, Shown>();
  private readonly glow: THREE.Sprite;
  private readonly heart: THREE.Sprite;
  private readonly wave: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly light = new THREE.PointLight(0xffffff, 0, 26, 1.8);
  private readonly embers: THREE.Sprite;
  private readonly dots: THREE.InstancedMesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private readonly landing: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private flash: Flash | null = null;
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
    this.embers = sprite();
    this.embers.material.color.set(0xff6a1f);
    const additive = () =>
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.wave = new THREE.Mesh(new THREE.RingGeometry(0, 1, 64), additive());
    this.wave.material.map = ringTexture();
    this.wave.rotation.x = -Math.PI / 2;
    this.wave.visible = false;
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), additive(), DOTS);
    this.dots.frustumCulled = false;
    this.dots.count = 0;
    this.landing = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 48), additive());
    this.landing.visible = false;
    this.smoke = new Smoke(SMOKE.radius, (from, way, limit) => solids.ray(from.x, from.y, from.z, way.x, way.y, way.z, limit).distance);
    this.root.add(this.confetti.mesh, this.smoke.mesh, this.glow, this.heart, this.embers, this.wave, this.light, this.dots, this.landing);
  }

  async load(loader: GLTFLoader, done: () => void): Promise<void> {
    const { scene } = await loader.loadAsync(modelsUrl);
    for (const name of Object.keys(NODES) as GrenadeName[]) this.models[name] = scene.getObjectByName(NODES[name])!;
    done();
  }

  make(kind: GrenadeName): THREE.Object3D {
    const holder = new THREE.Group();
    const model = this.models[kind].clone();
    model.position.set(0, 0, 0);
    model.scale.setScalar(SCALE[kind]);
    model.traverse((item) => (item.castShadow = true));
    holder.add(model);
    return holder;
  }

  begin(): void {
    for (const { model } of this.shown.values()) model.removeFromParent();
    this.shown.clear();
    this.confetti.clear();
    this.flash = null;
    this.glow.visible = this.heart.visible = this.wave.visible = this.landing.visible = false;
    this.light.intensity = 0;
    this.dots.count = 0;
  }

  thrown({ id, kind, owner, position }: Projectile, figures: ReadonlyMap<Fighter, Figure>): void {
    const model = this.make(kind);
    const start = new THREE.Vector3(...position);
    const from = figures.get(owner)!.release(new THREE.Vector3()).sub(start);
    if (from.length() > 1.5) from.set(0, 0, 0);
    this.root.add(model);
    const spin = new THREE.Vector3(5 + Math.random() * 4, Math.random() * 3, 4 + Math.random() * 4);
    this.shown.set(id, { model, from, spin, before: start });
  }

  burst({ id, kind, position }: Projectile): void {
    this.shown.get(id)?.model.removeFromParent();
    this.shown.delete(id);
    const place = new THREE.Vector3(...position);
    place.y += 0.12;
    const floor = position[1] - this.solids.ray(...position, 0, -1, 0, 12).distance;
    this.confetti.throw(place, floor, SHOWERS[kind]);
    if (kind === 'pinata') {
      this.particles.burst(place, NEON, 170, 24, floor);
      this.particles.burst(place, [0xffb35c, 0xfff0c0], 80, 15, floor);
      for (let i = 0; i < 4; i++) this.particles.puff(place, 9);
    } else if (kind === 'cempasuchil') this.particles.burst(place, PETALS, 70, 12, floor);
    else this.particles.burst(place, [0xff8a3c, 0xffc46b], 26, 4, floor);
    this.flash = { ...FLASHES[kind] };
    this.glow.position.copy(place);
    this.heart.position.copy(place);
    this.light.position.copy(place).setY(place.y + 0.6);
    this.light.color.set(this.flash.color);
    this.glow.material.color.set(this.flash.color);
    this.wave.position.set(place.x, floor + 0.06, place.z);
    this.wave.material.color.set(GRENADES[kind].color);
    this.wave.visible = kind !== 'copal';
  }

  aim(fighter: Fighter | null): void {
    const show = fighter?.toss && fighter.toss.time <= THROW.hold && fighter.alive;
    this.dots.count = 0;
    this.landing.visible = false;
    if (!show || !fighter.grenade || fighter.toss!.time < THROW.grab) return;
    const { eye, hand, look, grenade } = fighter;
    const start = this.solids.clear(eye, hand) ? hand : eye;
    const { path, normal } = arc(toss(start, look.yaw, look.pitch), this.solids, GRENADES[grenade].fuse);
    const color = GRENADES[grenade].color;
    this.dots.material.color.set(color);
    this.landing.material.color.set(color);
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
    this.dots.material.opacity = 0.85;
    if (!normal) return;
    const [x, y, z] = path[path.length - 1];
    const up = new THREE.Vector3(...normal);
    this.landing.position.set(x, y, z).addScaledVector(up, 0.03 - THROW.radius);
    this.landing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), up);
    this.landing.scale.setScalar(1.15 + Math.sin(this.clock * 7) * 0.12);
    this.landing.visible = true;
  }

  update(match: Match, seconds: number, share: number, camera: THREE.Vector3): void {
    this.clock += seconds;
    for (const projectile of match.projectiles) {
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
        this.particles.beam(tail, place, GRENADES[projectile.kind].color, 0.022, 0.28);
        before.copy(place);
      }
      if (projectile.kind === 'pinata') {
        const pulse = projectile.beep > 0.05 ? 0 : 1;
        model.scale.setScalar(1 + pulse * 0.12);
      }
    }
    this.burn(seconds);
    this.confetti.update(seconds, camera);
    this.smoke.update(
      match.clouds.map((cloud) => ({ id: cloud.id, center: cloud.center, share: cloudRadius(cloud) / SMOKE.radius, density: cloudDensity(cloud), age: cloud.age })),
      camera,
    );
    const last = match.clouds[match.clouds.length - 1];
    this.embers.visible = Boolean(last);
    if (last) {
      this.embers.position.set(last.center[0], last.floor + 0.15, last.center[2]);
      this.embers.scale.setScalar(1.6 + Math.sin(this.clock * 9) * 0.15);
      this.embers.material.opacity = 0.7 * cloudDensity(last);
    }
  }

  private burn(seconds: number): void {
    const { flash } = this;
    if (!flash) return;
    flash.age += seconds;
    const left = Math.max(0, 1 - flash.age / flash.life);
    this.glow.visible = this.heart.visible = left > 0;
    this.glow.material.opacity = left ** 1.5;
    this.heart.material.opacity = left ** 3;
    this.glow.scale.setScalar(flash.size * (1.1 - left * 0.4));
    this.heart.scale.setScalar(flash.size * 0.5);
    this.light.intensity = flash.light * left ** 2;
    this.wave.scale.setScalar(0.3 + (1 - left ** 2) * flash.size * 0.85);
    this.wave.material.opacity = left ** 2 * 0.8;
    if (left > 0) return;
    this.wave.visible = false;
    this.flash = null;
  }
}

