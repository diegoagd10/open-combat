import * as THREE from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WEAPONS, type WeaponName } from './datos';

const FILES = import.meta.glob<string>(
  ['../../art/modelos/{colibri,jaguar,garza}.glb', '../../art/modelos/juego/{colibri,jaguar,garza}-lejos.glb'],
  { query: '?url', import: 'default', eager: true },
);

const LOADS: Record<WeaponName, string> = { colibri: 'drum', jaguar: 'Cartucho', garza: 'Bateria' };

// Up close the light version is not visible: it only casts the shadow, which costs much less that way.
const CASTER = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

export class Stand {
  private readonly meshes: { mesh: THREE.Mesh; material: THREE.Material | THREE.Material[] }[] = [];

  constructor(near: readonly THREE.Object3D[], far: readonly THREE.Object3D[]) {
    for (const root of near) {
      root.traverse((item) => {
        item.receiveShadow = true;
        item.castShadow = false;
      });
    }
    for (const root of far) {
      root.traverse((item) => {
        item.castShadow = item.receiveShadow = true;
        if (item instanceof THREE.Mesh) this.meshes.push({ mesh: item, material: item.material });
      });
    }
  }

  use(near: boolean): void {
    for (const { mesh, material } of this.meshes) mesh.material = near ? CASTER : material;
  }
}

interface Model {
  near: THREE.Group;
  far: THREE.Group;
  shoot?: THREE.AnimationClip;
}

// Joins the parts that share a material, to draw each distant weapon in two calls.
function merge(root: THREE.Object3D): THREE.Group {
  const groups = new Map<THREE.Material, { place: number[]; normal: number[]; uv: number[]; index: number[] }>();
  const point = new THREE.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((item) => {
    if (!(item instanceof THREE.Mesh)) return;
    const { position, normal, uv } = item.geometry.attributes;
    const target = groups.get(item.material) ?? { place: [], normal: [], uv: [], index: [] };
    groups.set(item.material, target);
    const start = target.place.length / 3;
    const turn = new THREE.Matrix3().getNormalMatrix(item.matrixWorld);
    for (let i = 0; i < position.count; i++) {
      target.place.push(...point.fromBufferAttribute(position, i).applyMatrix4(item.matrixWorld).toArray());
      target.normal.push(...point.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize().toArray());
      target.uv.push(uv?.getX(i) ?? 0, uv?.getY(i) ?? 0);
    }
    for (let i = 0; i < item.geometry.index!.count; i++) target.index.push(start + item.geometry.index!.getX(i));
  });
  const merged = new THREE.Group();
  for (const [material, { place, normal, uv, index }] of groups) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    merged.add(new THREE.Mesh(geometry, material));
  }
  return merged;
}

export class Armory {
  private readonly models = {} as Record<WeaponName, Model>;

  static readonly files = 6;

  async load(loader: GLTFLoader, done: () => void): Promise<void> {
    const get = async (path: string) => {
      const file = await loader.loadAsync(FILES[path]);
      done();
      return file;
    };
    await Promise.all(
      (Object.keys(WEAPONS) as WeaponName[]).map(async (name) => {
        const [near, far] = await Promise.all([get(`../../art/modelos/${name}.glb`), get(`../../art/modelos/juego/${name}-lejos.glb`)]);
        this.models[name] = {
          near: near.scene,
          far: merge(far.scene),
          shoot: near.animations.find((clip) => clip.name === 'Disparar'),
        };
      }),
    );
  }

  make(name: WeaponName): Gun {
    return new Gun(name, this.models[name]);
  }
}

export class Gun {
  readonly root = new THREE.Group();
  readonly load: THREE.Object3D;
  readonly exit: THREE.Object3D;
  private readonly near: THREE.Object3D;
  private readonly far: THREE.Object3D;
  private readonly stand: Stand;
  private readonly rest = new THREE.Matrix4();
  private readonly mixer?: THREE.AnimationMixer;
  private readonly action?: THREE.AnimationAction;

  constructor(readonly name: WeaponName, model: Model) {
    this.near = model.near.clone();
    this.far = model.far.clone();
    this.root.add(this.near, this.far);
    this.stand = new Stand([this.near], [this.far]);
    this.load = this.near.getObjectByName(LOADS[name])!;
    this.exit = this.near.getObjectByName('SalidaDisparo')!;
    this.load.updateMatrix();
    this.rest.copy(this.load.matrix);
    this.load.matrixAutoUpdate = false;
    if (model.shoot) {
      this.mixer = new THREE.AnimationMixer(this.near);
      // The character's reload moves the magazine, not this animation.
      const tracks = model.shoot.tracks.filter((track) => !track.name.startsWith(LOADS[name]));
      this.action = this.mixer.clipAction(new THREE.AnimationClip(name, model.shoot.duration, tracks)).play();
      this.action.paused = true;
    }
    this.detail(true);
  }

  detail(near: boolean): void {
    this.near.visible = near;
    this.stand.use(near);
  }

  get close(): boolean {
    return this.near.visible;
  }

  // `shotAge`: seconds since the last shot. Moves the slide, the muzzle and the knobs.
  update(shotAge: number): void {
    if (!this.mixer || !this.action || !this.close) return;
    const time = Math.min(shotAge, this.action.getClip().duration - 1e-3);
    if (this.action.time === time) return;
    this.action.time = time;
    this.mixer.update(0);
  }

  // `place`: the magazine relative to the weapon, during a reload.
  setLoad(place: THREE.Matrix4 | null): void {
    this.load.matrix.copy(place ?? this.rest);
    this.load.visible = place === null || place.getMaxScaleOnAxis() > 0.05;
    this.load.matrixWorldNeedsUpdate = true;
  }
}
