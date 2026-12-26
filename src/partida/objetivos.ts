import * as THREE from 'three';
import { Cloth } from '../flag/cloth';
import type { Fighter } from './combatiente';
import { CAPTURE, HOTSPOT, TEAMS, type TeamName } from './datos';
import type { Figure } from './figura';
import type { FlagObjective, Objective } from './modos';
import type { HotspotObjective } from './punto';
import type { Point } from './solidos';

const POLE = 2.5;
const SHEET = { width: 1.5, height: 0.95 };
const BACK = { lean: 0.22, scale: 0.72, lift: 0.95, behind: 0.26 };
const OWN = 0.46;
const BEAM = 7;
const FENCE = 2.6;
const NEUTRAL = 0xffd166;
const DISPUTED = 0xffffff;

const EMBLEMS: Record<TeamName, string> = {
  red: 'M58 6 L26 58 L48 58 L38 96 L76 40 L52 40 Z',
  serpiente: 'M74 18 C40 4 18 26 40 42 C62 56 84 62 62 82 C46 96 24 86 22 74 L32 70 C38 82 52 82 56 72 C60 62 28 58 24 38 C20 12 56 2 80 12 Z',
};

function emblem(team: TeamName): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 256;
  const paint = canvas.getContext('2d')!;
  const color = `#${TEAMS[team].color.toString(16).padStart(6, '0')}`;
  paint.fillStyle = '#0a1020';
  paint.fillRect(0, 0, 384, 256);
  paint.strokeStyle = color;
  paint.lineWidth = 16;
  paint.strokeRect(14, 14, 356, 228);
  paint.translate(92, 28);
  paint.scale(2, 2);
  paint.fillStyle = color;
  paint.fill(new Path2D(EMBLEMS[team]));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false;
  return texture;
}

class Standard {
  readonly root = new THREE.Group();
  private readonly cloth = new Cloth(SHEET.width, SHEET.height, 12, 8);
  private readonly geometry = new THREE.BufferGeometry();

  constructor(readonly team: TeamName) {
    const { cloth, geometry } = this;
    cloth.wind.speed = 5;
    const moving = (data: Float32Array) => new THREE.BufferAttribute(data, 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', moving(cloth.positions));
    geometry.setAttribute('normal', moving(cloth.normals));
    geometry.setAttribute('uv', new THREE.BufferAttribute(cloth.uvs, 2));
    geometry.setIndex(new THREE.BufferAttribute(cloth.indices, 1));
    const map = emblem(team);
    const sheet = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
    sheet.position.y = POLE;
    sheet.frustumCulled = false;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.035, POLE + 0.08, 8).translate(0, POLE / 2, 0),
      new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: 0.7, roughness: 0.35 }),
    );
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.09).translate(0, POLE + 0.12, 0), new THREE.MeshBasicMaterial({ color: TEAMS[team].color }));
    this.root.add(sheet, pole, tip);
    for (let i = 0; i < 90; i++) cloth.step();
  }

  update(seconds: number): void {
    this.cloth.update(seconds);
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
  }
}

export class Ring {
  readonly root = new THREE.Group();
  private readonly paint: THREE.MeshBasicMaterial;
  private readonly glow: THREE.ShaderMaterial;

  constructor(color: number, radius: number, height = BEAM) {
    const shared = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
    this.paint = new THREE.MeshBasicMaterial({ ...shared, color, opacity: 0.85 });
    this.glow = new THREE.ShaderMaterial({
      ...shared,
      uniforms: { tint: { value: new THREE.Color(color) }, force: { value: 0.2 } },
      vertexShader: 'varying float up; void main() { up = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float up; uniform vec3 tint; uniform float force; void main() { gl_FragColor = vec4(tint, force * pow(1.0 - up, 2.5)); }',
    });
    const line = new THREE.Mesh(new THREE.RingGeometry(radius - 0.09, radius, 64).rotateX(-Math.PI / 2).translate(0, 0.04, 0), this.paint);
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 48, 1, true).translate(0, height / 2, 0), this.glow);
    this.root.add(line, wall);
  }

  tint(color: number): void {
    this.paint.color.setHex(color);
    this.glow.uniforms.tint.value.setHex(color);
  }

  place([x, y, z]: Point): void {
    this.root.position.set(x, y, z);
  }

  pulse(force: number): void {
    this.glow.uniforms.force.value = force;
  }
}

export class Props {
  readonly root = new THREE.Group();
  private readonly flags: Standard[] = [];
  private readonly rings = new Map<TeamName, Ring>();
  private readonly zones: Ring[] = [];
  private clock = 0;

  begin(objective: Objective | null): void {
    this.root.visible = objective !== null;
    for (const { root } of [...this.flags, ...this.rings.values()]) root.visible = objective?.name === 'bandera';
    for (const { root } of this.zones) root.visible = false;
    if (objective?.name === 'punto' && !this.zones.length) {
      for (let i = 0; i < 2; i++) this.zones.push(new Ring(NEUTRAL, HOTSPOT.radius, FENCE));
      this.root.add(...this.zones.map(({ root }) => root));
    }
    if (objective?.name !== 'bandera') return;
    const { banners } = objective as FlagObjective;
    for (const team of ['red', 'serpiente'] as const) {
      if (!this.rings.has(team)) {
        const ring = new Ring(TEAMS[team].color, CAPTURE.plantReach);
        const flag = new Standard(team);
        this.rings.set(team, ring);
        this.flags.push(flag);
        this.root.add(ring.root, flag.root);
      }
      this.rings.get(team)!.place(banners[team].home);
    }
  }

  update(objective: Objective | null, figures: ReadonlyMap<Fighter, Figure>, eye: THREE.Vector3, seconds: number): void {
    this.clock += seconds;
    if (objective?.name === 'punto') this.mark(objective as HotspotObjective);
    if (objective?.name !== 'bandera') return;
    const { banners } = objective as FlagObjective;
    for (const flag of this.flags) {
      const { state, carrier, point } = banners[flag.team];
      const { root } = flag;
      root.rotation.set(0, 0, 0);
      root.scale.setScalar(1);
      if (carrier) {
        const { position } = figures.get(carrier)!.root;
        const { facing } = carrier;
        const drop = carrier.crouched ? 0.35 : 0;
        root.rotation.set(-BACK.lean, facing + Math.PI, 0, 'YXZ');
        root.position.set(position.x + Math.sin(facing) * BACK.behind, position.y + BACK.lift - drop, position.z + Math.cos(facing) * BACK.behind);
        root.scale.setScalar(carrier.human ? OWN : BACK.scale);
        root.visible = figures.get(carrier)!.root.visible;
      } else {
        root.position.set(...point);
        if (state === 'dropped') root.rotation.set(0, 0, -0.35);
        root.visible = Math.hypot(point[0] - eye.x, point[2] - eye.z) > SHEET.width + 0.5;
      }
      flag.update(seconds);
    }
    for (const [, ring] of this.rings) ring.pulse(0.17 + Math.sin(this.clock * 2.2) * 0.04);
  }

  private mark({ zone, next, holder, contested }: HotspotObjective): void {
    const [current, coming] = this.zones;
    const beat = Math.sin(this.clock * (contested ? 9 : 2.2));
    current.root.visible = true;
    current.place(zone.point);
    current.tint(contested ? DISPUTED : holder ? TEAMS[holder].color : NEUTRAL);
    current.pulse(0.3 + beat * 0.08);
    coming.root.visible = next !== null;
    if (!next) return;
    coming.place(next.point);
    coming.pulse(0.12 + beat * 0.06);
  }
}
