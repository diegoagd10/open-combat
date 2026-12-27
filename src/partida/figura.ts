import * as THREE from 'three';
import type { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { DODGE, dodgeProgress } from '../dodge';
import { GRAVITY, JUMP_SPEED } from '../physics';
import { Stand, type Armory, type Gun } from './armas';
import type { Fighter } from './combatiente';
import { BLAST, CHARACTERS, RULES, SPEEDS, TEAMS, THROW, type CharacterName, type WeaponName } from './datos';
import type { Point } from './solidos';

const FILES = import.meta.glob<string>('../../art/modelos/juego/{luz,capitan,cuervo,patron,compa,comandante}.glb', { query: '?url', import: 'default', eager: true });

const FRAME = 1 / 30;
const FADE = 0.15;
const TAKEOFF = 0.12;
const AIRBORNE = (2 * JUMP_SPEED) / GRAVITY;
const CROUCHED_AT = 1.4;
const AIMED_AT = 1;
const RAISE = [0.2, 0.5] as const;
const HANDS_CHANGE = 0.15;
const DRAW = 0.7;
const LOOK_UP = 50 * THREE.MathUtils.DEG2RAD;
const LOOK_DOWN = 40 * THREE.MathUtils.DEG2RAD;
const TWIST = 60 * THREE.MathUtils.DEG2RAD;
const FLINCH = 0.3;
const BLAST_FELT = 0.45;
const PALM = new THREE.Vector3(0, 0.09, 0.05);
const RISE = 1.9;

const SUFFIX: Record<WeaponName, string> = { colibri: '', jaguar: 'Jaguar', garza: 'Garza' };
const TITLE: Record<WeaponName, string> = { colibri: 'Colibri', jaguar: 'Jaguar', garza: 'Garza' };
const SHOT_LENGTH: Record<WeaponName, number> = { colibri: 0, jaguar: 1, garza: 1.9 };

// Metres per second of each cycle, so the feet do not slide.
const PACE: Record<string, number> = {
  Sigilo: SPEEDS.crouch,
  Caminar: SPEEDS.aimForward,
  Retroceder: SPEEDS.aimSide,
  CaminarIzquierda: SPEEDS.aimSide,
  CaminarDerecha: SPEEDS.aimSide,
  Trotar: SPEEDS.jog,
  Esprintar: SPEEDS.sprint,
};

type Reader = (time: number) => ArrayLike<number>;

// The Three.js types do not declare this method, which every track does have.
function reader(track: THREE.KeyframeTrack): Reader {
  const { createInterpolant } = track as unknown as { createInterpolant: (out: Float32Array) => THREE.Interpolant };
  const interpolant = createInterpolant.call(track, new Float32Array(4));
  return (time) => interpolant.evaluate(time) as ArrayLike<number>;
}

const LEGS = /Hips|UpLeg|Leg|Foot|Toe/;
const UNIT = new THREE.Vector3(1, 1, 1);
const SIDE = new THREE.Vector3(0, 0, 1);
const FRONT = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

class Rail {
  private readonly places: THREE.Vector3[] = [];
  private readonly turns: THREE.Quaternion[] = [];
  private readonly sizes: number[] = [];

  add(matrix: THREE.Matrix4): void {
    const place = new THREE.Vector3();
    const turn = new THREE.Quaternion();
    const size = new THREE.Vector3();
    matrix.decompose(place, turn, size);
    this.places.push(place);
    this.turns.push(turn);
    this.sizes.push(size.x);
  }

  // The files store each part at its own scale. Here they all end up at the weapon's scale.
  normalize(size: number): this {
    const top = Math.max(...this.sizes);
    this.sizes.forEach((value, i) => (this.sizes[i] = (value / top) * size));
    return this;
  }

  at(time: number, out: THREE.Matrix4): THREE.Matrix4 {
    const last = this.places.length - 1;
    const frame = Math.min(last, Math.max(0, time / FRAME));
    const i = Math.min(last - 1, Math.floor(frame));
    const share = frame - i;
    const size = this.sizes[i] + (this.sizes[i + 1] - this.sizes[i]) * share;
    return out.compose(
      this.places[i].clone().lerp(this.places[i + 1], share),
      this.turns[i].clone().slerp(this.turns[i + 1], share),
      new THREE.Vector3().setScalar(Math.max(size, 1e-4)),
    );
  }
}

interface Change {
  drawnBySpine: Rail;
  drawnByHand: Rail;
  putByHand: Rail;
  putBySpine: Rail;
}

type Split = { legs: THREE.AnimationClip; torso: THREE.AnimationClip };

export class Kit {
  readonly clips = new Map<string, Split>();
  readonly grips = {} as Record<WeaponName, THREE.Matrix4>;
  readonly holsters = {} as Record<WeaponName, THREE.Matrix4>;
  readonly loads = {} as Record<WeaponName, Rail>;
  readonly changes = new Map<string, Change>();

  private constructor(
    readonly scene: THREE.Group,
    animations: THREE.AnimationClip[],
    readonly height: number,
  ) {
    for (const clip of animations) this.clips.set(clip.name, this.split(clip));
    this.measure(animations);
  }

  static files(names: readonly CharacterName[]): CharacterName[] {
    return [...new Set(names.flatMap((name) => [CHARACTERS[name].moves, name]))];
  }

  static async load(loader: GLTFLoader, names: readonly CharacterName[], done: () => void): Promise<Record<CharacterName, Kit>> {
    const files = Kit.files(names);
    const models = await Promise.all(files.map(async (name) => {
      const model = await loader.loadAsync(FILES[`../../art/modelos/juego/${name}.glb`]);
      done();
      return model;
    }));
    const kits = {} as Record<CharacterName, Kit>;
    for (const [i, name] of files.entries()) {
      const { scene, animations } = models[i];
      const { height, moves } = CHARACTERS[name];
      kits[name] = moves === name ? new Kit(scene, animations, height) : kits[moves].dress(scene);
    }
    return kits;
  }

  private dress(scene: THREE.Group): Kit {
    return Object.assign(Object.create(Kit.prototype) as Kit, this, { scene, thickness: 0 });
  }

  private thickness = 0;

  /** Metres from the middle of the chest to the surface of the back, where the flag goes. */
  get depth(): number {
    if (this.thickness) return this.thickness;
    const { skeleton, bindMatrix, geometry } = this.scene.getObjectByName('Lejos') as THREE.SkinnedMesh;
    const chest = skeleton.bones.findIndex(({ name }) => name === 'mixamorigSpine2');
    const toChest = skeleton.boneInverses[chest].clone().multiply(bindMatrix);
    const position = geometry.attributes.position as THREE.BufferAttribute;
    const point = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      const { x, y, z } = point.fromBufferAttribute(position, i).applyMatrix4(toChest).multiplyScalar(this.height);
      if (Math.abs(z - 0.03) < 0.06 && y > -0.12 && y < 0.14) this.thickness = Math.max(this.thickness, -x);
    }
    return this.thickness;
  }

  has(name: string): boolean {
    return this.clips.has(name);
  }

  private split(clip: THREE.AnimationClip): Split {
    const legs: THREE.KeyframeTrack[] = [];
    const torso: THREE.KeyframeTrack[] = [];
    const hips = clip.tracks.find(({ name }) => name === 'mixamorigHips.quaternion')!;
    const turn = reader(hips);
    for (const track of clip.tracks) {
      const [bone, property] = track.name.split('.');
      if (!bone.startsWith('mixamorig') || property === 'scale') continue;
      if (property === 'position') {
        if (bone === 'mixamorigHips') legs.push(this.inPlace(clip, track));
      } else if (LEGS.test(bone)) legs.push(track);
      else if (bone === 'mixamorigSpine') {
        // The first vertebra is stored without the hip rotation, so any torso can be blended with any step.
        const free = track.clone();
        const spine = new THREE.Quaternion();
        const pelvis = new THREE.Quaternion();
        const values = Float32Array.from({ length: track.times.length * 4 }, () => 0);
        const own = reader(track);
        track.times.forEach((time, i) => {
          pelvis.fromArray(turn(time));
          spine.fromArray(own(time));
          pelvis.multiply(spine).normalize().toArray(values, i * 4);
        });
        free.values = values;
        torso.push(free);
      } else torso.push(track);
    }
    return {
      legs: new THREE.AnimationClip(`${clip.name}|legs`, clip.duration, legs),
      torso: new THREE.AnimationClip(`${clip.name}|torso`, clip.duration, torso),
    };
  }

  // Removes the forward motion that comes with the capture: the game moves the character.
  private inPlace(clip: THREE.AnimationClip, track: THREE.KeyframeTrack): THREE.KeyframeTrack {
    const free = track.clone();
    const values = Float32Array.from(track.values);
    const { times } = track;
    const last = values.length - 3;
    const { name, duration } = clip;
    if (PACE[name]) {
      const length = times[times.length - 1] || 1;
      const [dx, dz] = [values[last] - values[0], values[last + 2] - values[2]];
      let [mx, mz] = [0, 0];
      times.forEach((time, i) => {
        values[i * 3] -= (dx * time) / length;
        values[i * 3 + 2] -= (dz * time) / length;
        mx += values[i * 3] / times.length;
        mz += values[i * 3 + 2] / times.length;
      });
      for (let i = 0; i < times.length; i++) {
        values[i * 3] -= mx;
        values[i * 3 + 2] -= mz;
      }
    } else if (name === 'Saltar') {
      times.forEach((time, i) => {
        const air = THREE.MathUtils.clamp(time - TAKEOFF, 0, AIRBORNE);
        values[i * 3 + 1] -= (JUMP_SPEED * air - (GRAVITY * air * air) / 2) / this.height;
      });
    } else if (name.startsWith('Esquivar')) {
      const side = name === 'EsquivarDerecha' ? 1 : -1;
      const flight = DODGE.landing - DODGE.takeoff;
      times.forEach((time, i) => {
        const air = THREE.MathUtils.clamp(time - DODGE.takeoff, 0, flight);
        values[i * 3 + 1] -= ((GRAVITY / 2) * air * (flight - air)) / this.height;
        values[i * 3 + 2] -= (side * DODGE.distance * dodgeProgress(time)) / this.height;
      });
    }
    free.values = values;
    free.times = Float32Array.from(times, (time) => Math.min(time, duration));
    return free;
  }

  // Reads from the animations where each weapon goes: in the hand, on the back and while switching.
  private measure(animations: THREE.AnimationClip[]): void {
    const model = clone(this.scene);
    const mixer = new THREE.AnimationMixer(model);
    const node = (name: string) => model.getObjectByName(name)!;
    const hand = node('mixamorigRightHand');
    const spine = node('mixamorigSpine');
    const size = 1 / this.height;
    const relative = (to: THREE.Object3D, item: THREE.Object3D) => to.matrixWorld.clone().invert().multiply(item.matrixWorld);
    const visit = (name: string, times: number[], see: () => void) => {
      const action = mixer.clipAction(animations.find((clip) => clip.name === name)!).play();
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      for (const time of times) {
        action.time = Math.min(time, action.getClip().duration);
        action.paused = true;
        mixer.update(0);
        model.updateMatrixWorld(true);
        see();
      }
      action.stop();
    };
    const frames = (length: number) => Array.from({ length: Math.round(length / FRAME) + 1 }, (_, i) => i * FRAME);
    const scaled = (matrix: THREE.Matrix4) => {
      const place = new THREE.Vector3();
      const turn = new THREE.Quaternion();
      matrix.decompose(place, turn, new THREE.Vector3());
      return matrix.compose(place, turn, new THREE.Vector3().setScalar(size));
    };

    for (const name of Object.keys(SUFFIX) as WeaponName[]) {
      visit(`Apuntar${SUFFIX[name]}`, [AIMED_AT], () => {
        this.grips[name] = scaled(relative(hand, node(name === 'colibri' ? 'Colibri' : 'Arma')));
      });
      const rail = new Rail();
      const inverse = this.grips[name].clone().invert();
      visit(`Recargar${SUFFIX[name]}`, frames(3.4), () => {
        rail.add(inverse.clone().multiply(relative(hand, node(name === 'colibri' ? 'Tambor' : 'Carga'))));
      });
      this.loads[name] = rail.normalize(1);
      for (const other of Object.keys(SUFFIX) as WeaponName[]) {
        if (other === name) continue;
        const drawn = node(other === 'colibri' ? 'Colibri' : 'Arma');
        const put = node(name === 'colibri' ? 'Colibri' : 'ArmaGuardada');
        const change: Change = { drawnBySpine: new Rail(), drawnByHand: new Rail(), putByHand: new Rail(), putBySpine: new Rail() };
        visit(`Cambiar${TITLE[name]}Por${TITLE[other]}`, frames(2.1), () => {
          change.drawnBySpine.add(relative(spine, drawn));
          change.drawnByHand.add(relative(hand, drawn));
          change.putByHand.add(relative(hand, put));
          change.putBySpine.add(relative(spine, put));
        });
        for (const item of Object.values(change) as Rail[]) item.normalize(size);
        this.changes.set(`${name}-${other}`, change);
        this.holsters[name] = change.putBySpine.at(2.1, new THREE.Matrix4());
      }
    }
  }
}

interface Entry {
  action: THREE.AnimationAction;
  weight: number;
}

// A layer is half of the body. It goes from one animation to another without jumps.
class Layer {
  private readonly entries = new Map<string, Entry>();
  current = '';

  constructor(
    private readonly mixer: THREE.AnimationMixer,
    private readonly kit: Kit,
    private readonly half: keyof Split,
  ) {}

  play(name: string, time: number, seconds: number, fade = FADE): void {
    let entry = this.entries.get(name);
    if (!entry) {
      const action = this.mixer.clipAction(this.kit.clips.get(name)![this.half]).play();
      action.paused = true;
      action.setEffectiveWeight(0);
      entry = { action, weight: 0 };
      this.entries.set(name, entry);
    }
    if (!this.current) entry.weight = 1;
    this.current = name;
    entry.action.time = Math.min(time, entry.action.getClip().duration - 1e-4);
    const share = fade > 0 ? Math.min(1, seconds / fade) : 1;
    let total = 0;
    for (const item of this.entries.values()) {
      item.weight = Math.max(0, Math.min(1, item.weight + (item === entry ? share : -share)));
      total += item.weight;
    }
    for (const item of this.entries.values()) item.action.setEffectiveWeight(item.weight / total);
  }

  // The cycles share their phase, so the feet do not cross when the step changes.
  keepPace(phase: number): void {
    for (const [name, { action, weight }] of this.entries) {
      if (weight > 0 && PACE[name]) action.time = phase * action.getClip().duration * 0.9999;
    }
  }
}

interface Loose {
  gun: Gun;
  speed: THREE.Vector3;
  spin: number;
}

export class Figure {
  readonly root = new THREE.Group();
  readonly guns = {} as Record<WeaponName, Gun>;
  private readonly model: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly legs: Layer;
  private readonly torso: Layer;
  private readonly bones: Record<'hips' | 'spine' | 'spine1' | 'spine2' | 'neck' | 'head' | 'top' | 'hand' | 'leftHand', THREE.Object3D>;
  private readonly near: THREE.Object3D[] = [];
  private readonly far: THREE.Object3D[] = [];
  private readonly stand: Stand;
  private readonly glow: THREE.SkinnedMesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private readonly loose: Loose[] = [];
  private held: THREE.Object3D | null = null;
  private gesture: { name: string; time: number } | null = null;
  private phase = 0;
  private raise = 0;
  private smoothY = NaN;
  private landed = Infinity;
  private flying = false;
  private fallen = false;
  private ending: 'Victoria' | 'Derrota' | null = null;
  private endTime = 0;
  private risen = Infinity;
  private pushed = Infinity;
  private pushedFrom = 0;
  private rested = 0;
  private clock = Math.random() * 6;
  private readonly back: { bone: THREE.Object3D; mixed: THREE.Quaternion }[];

  constructor(
    private readonly kit: Kit,
    armory: Armory,
    readonly fighter: Fighter,
  ) {
    this.model = clone(kit.scene);
    this.model.scale.setScalar(kit.height);
    this.root.add(this.model);
    const bone = (name: string) => this.model.getObjectByName(`mixamorig${name}`)!;
    this.bones = {
      hips: bone('Hips'), spine: bone('Spine'), spine1: bone('Spine1'), spine2: bone('Spine2'),
      neck: bone('Neck'), head: bone('Head'), top: bone('HeadTop_End'), hand: bone('RightHand'), leftHand: bone('LeftHand'),
    };
    this.back = [this.bones.spine, this.bones.spine1, this.bones.spine2].map((bone) => ({ bone, mixed: bone.quaternion.clone() }));
    let distant: THREE.SkinnedMesh | undefined;
    this.model.traverse((item) => {
      if (!(item instanceof THREE.Mesh)) return;
      item.frustumCulled = false;
      if (item instanceof THREE.SkinnedMesh && item.name === 'Lejos') {
        distant = item;
        this.far.push(item);
      } else this.near.push(item);
    });
    this.stand = new Stand(this.near, this.far);
    this.glow = new THREE.SkinnedMesh(
      distant!.geometry,
      new THREE.MeshBasicMaterial({
        color: TEAMS[fighter.team].color,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
    );
    this.glow.bind(distant!.skeleton, distant!.bindMatrix);
    this.glow.frustumCulled = false;
    this.glow.visible = false;
    distant!.parent!.add(this.glow);
    this.mixer = new THREE.AnimationMixer(this.model);
    this.legs = new Layer(this.mixer, kit, 'legs');
    this.torso = new Layer(this.mixer, kit, 'torso');
    for (const name of fighter.weapons) {
      this.guns[name] = armory.make(name);
      this.guns[name].root.matrixAutoUpdate = false;
    }
    this.detail(true);
  }

  // The weapon looks smaller than the body, so it switches to its light version sooner.
  detail(near: boolean, gunsNear = near): void {
    for (const item of this.near) item.visible = near;
    this.stand.use(near);
    for (const gun of Object.values(this.guns)) gun.detail(gunsNear);
  }

  hold(grenade: THREE.Object3D): void {
    this.held = grenade;
    grenade.visible = false;
    grenade.scale.multiplyScalar(1 / this.kit.height);
    this.bones.leftHand.add(grenade);
    grenade.position.copy(PALM).divideScalar(this.kit.height);
  }

  release(out: THREE.Vector3): THREE.Vector3 {
    return this.held!.getWorldPosition(out);
  }

  finish(won: boolean): void {
    this.ending = won ? 'Victoria' : 'Derrota';
    this.endTime = 0;
  }

  reset(): void {
    this.ending = null;
    this.smoothY = NaN;
  }

  muzzle(out: THREE.Vector3): THREE.Vector3 {
    return this.guns[this.fighter.held].exit.getWorldPosition(out);
  }

  /** Where the chest is and how it is turned: x to the front, y up and z to the right. */
  chest(place: THREE.Vector3, turn: THREE.Quaternion): void {
    this.bones.spine2.matrixWorld.decompose(place, turn, new THREE.Vector3());
  }

  get depth(): number {
    return this.kit.depth;
  }

  // `share`: how much of the next step has already passed, to draw between one step and the next.
  update(seconds: number, share = 1): void {
    const { fighter, root, model } = this;
    const { body, before } = fighter;
    if (!fighter.alive !== this.fallen) this.change(!fighter.alive);
    this.smoothY = body.grounded && Math.abs(this.smoothY - body.y) < 1 ? THREE.MathUtils.damp(this.smoothY, body.y, 18, seconds) : before.y + (body.y - before.y) * share;
    root.position.set(before.x + (body.x - before.x) * share, this.smoothY, before.z + (body.z - before.z) * share);
    model.rotation.y = fighter.facing + Math.PI / 2;
    root.visible = fighter.dead === null || (fighter.dead < RULES.bodyStays && fighter.dead >= 0);

    const speed = Math.hypot(fighter.velocity.x, fighter.velocity.z);
    this.gesture = this.express();
    const grip = fighter.toss?.time ?? 0;
    if (this.held) this.held.visible = fighter.alive && grip > THROW.grab && grip < THROW.release;
    this.moveLegs(seconds, speed);
    this.moveTorso(seconds);
    this.legs.keepPace(this.phase);
    this.torso.keepPace(this.phase);
    // The mixer only writes the bones that changed, so each frame starts without the lean of the previous one.
    for (const { bone, mixed } of this.back) bone.quaternion.copy(mixed);
    this.mixer.update(0);
    for (const { bone, mixed } of this.back) mixed.copy(bone.quaternion);
    this.bend(seconds);
    this.holdGuns();
    root.updateMatrixWorld(true);
    this.dropGuns(seconds);
    this.share();

    const shine = fighter.alive ? Math.min(1, fighter.protection / 0.5) : 0;
    this.glow.visible = shine > 0;
    this.glow.material.opacity = shine * 0.35;
  }

  private express(): { name: string; time: number } | null {
    const { fighter } = this;
    const { toss, blastAge } = fighter;
    if (!fighter.alive || this.ending || fighter.dodge.active) return null;
    if (toss) return { name: 'LanzarGranada', time: toss.time };
    const { fire, aim } = fighter.intent;
    const busy = fighter.human && (fire || aim || fighter.shotAge < 0.6 || fighter.reload !== null || fighter.swap !== null);
    if (blastAge >= BLAST.reaction || (busy && blastAge > BLAST_FELT)) return null;
    const front = Math.cos(fighter.blastAngle - fighter.facing) > 0;
    return { name: front ? 'ExplosionFrente' : 'ExplosionEspalda', time: blastAge };
  }

  private moveLegs(seconds: number, speed: number): void {
    const { fighter, legs } = this;
    const { body, velocity, facing } = fighter;
    if (fighter.dead !== null) {
      const behind = Math.cos(fighter.hurtAngle - facing) < -0.4;
      if (fighter.blown && !behind) {
        legs.play('MorirExplosion', fighter.dead, seconds, 0.08);
        return;
      }
      legs.play(behind && this.kit.has('CaerAdelante') ? 'CaerAdelante' : legs.current.startsWith('Caer') ? legs.current : 'Morir', fighter.dead, seconds, 0.1);
      return;
    }
    if (this.ending && this.kit.has(this.ending)) {
      this.endTime += seconds;
      legs.play(this.ending, this.endTime, seconds, 0.3);
      return;
    }
    this.risen = speed > 0.35 || !body.grounded || fighter.intent.aim || fighter.intent.fire || fighter.swap || this.gesture ? Infinity : this.risen + seconds;
    if (this.rising) {
      legs.play('Aparecer', this.risen, seconds, 0.1);
      return;
    }
    if (fighter.leaping) {
      legs.play('Saltar', fighter.dodge.share * (TAKEOFF + AIRBORNE), seconds, 0.08);
      return;
    }
    if (fighter.dodge.active) {
      legs.play(fighter.dodge.direction > 0 ? 'EsquivarDerecha' : 'EsquivarIzquierda', fighter.dodge.elapsed, seconds, 0.06);
      return;
    }
    const flying = !body.grounded && fighter.airTime > 0.05;
    if (this.flying && !flying) this.landed = 0;
    this.flying = flying;
    this.landed += seconds;
    if (flying) {
      legs.play('Saltar', TAKEOFF + Math.min(fighter.airTime, AIRBORNE - 0.04), seconds, 0.08);
      return;
    }
    if (speed < 0.35) {
      this.phase = 0;
      if (this.gesture && !fighter.crouched) legs.play(this.gesture.name, this.gesture.time, seconds, 0.12);
      else if (this.landed < 0.6 && !fighter.crouched) legs.play('Saltar', TAKEOFF + AIRBORNE + this.landed, seconds, 0.08);
      else if (fighter.crouched) legs.play('Agacharse', CROUCHED_AT, seconds, 0.2);
      else if (this.kit.has('Reposo')) legs.play('Reposo', this.rest(seconds), seconds, 0.2);
      else legs.play('Apuntar', 0, seconds, 0.2);
      return;
    }
    const ahead = -velocity.x * Math.sin(facing) - velocity.z * Math.cos(facing);
    const aside = velocity.x * Math.cos(facing) - velocity.z * Math.sin(facing);
    let name = 'Caminar';
    if (fighter.crouched) name = 'Sigilo';
    else if (fighter.sprinting && speed > 5) name = 'Esprintar';
    else if (speed > 2.6) name = 'Trotar';
    else if (Math.abs(aside) > Math.abs(ahead) * 1.2) name = aside > 0 ? 'CaminarDerecha' : 'CaminarIzquierda';
    else if (ahead < 0) name = 'Retroceder';
    const way = fighter.crouched && ahead < -0.1 ? -1 : 1;
    const length = this.kit.clips.get(name)!.legs.duration;
    this.phase = (this.phase + (way * seconds * Math.min(speed, 9)) / PACE[name] / length + 1) % 1;
    legs.play(name, this.phase * length, seconds);
  }

  // The animation was made with the Colibrí in the hands.
  private get rising(): boolean {
    return this.risen < RISE && this.fighter.held === 'colibri' && this.kit.has('Aparecer');
  }

  // The torso keeps aiming, or running, during a hop of the player.
  private get steady(): boolean {
    return this.fighter.leaping || (this.fighter.human && this.fighter.intent.aim);
  }

  private rest(seconds: number): number {
    this.rested = (this.rested + seconds) % this.kit.clips.get('Reposo')!.legs.duration;
    return this.rested;
  }

  private moveTorso(seconds: number): void {
    const { fighter, torso, legs } = this;
    const { held, swap, reload } = fighter;
    const raised = (fighter.engaged || fighter.intent.fire) && !this.gesture;
    this.raise = THREE.MathUtils.clamp(this.raise + (raised ? seconds / 0.16 : -seconds / 0.3), 0, 1);
    if (!fighter.alive || (fighter.dodge.active && !this.steady) || this.rising || (this.ending && this.kit.has(this.ending))) {
      const time = fighter.dead ?? (this.ending ? this.endTime : this.rising ? this.risen : fighter.dodge.elapsed);
      torso.play(legs.current, time, seconds, fighter.alive ? 0.08 : 0.1);
      return;
    }
    if (this.gesture) {
      torso.play(this.gesture.name, this.gesture.time, seconds, 0.12);
      return;
    }
    const aim = `Apuntar${SUFFIX[held]}`;
    if (swap) torso.play(`Cambiar${TITLE[swap.from]}Por${TITLE[swap.to]}`, swap.time, seconds);
    else if (reload !== null) torso.play(`Recargar${SUFFIX[held]}`, reload, seconds);
    else if (fighter.sprinting && legs.current === 'Esprintar') torso.play('Esprintar', this.phase, seconds);
    else if (raised || this.raise > 0) {
      if (fighter.shotAge < SHOT_LENGTH[held]) torso.play(`Disparar${SUFFIX[held]}`, fighter.shotAge, seconds, 0.05);
      else torso.play(aim, this.raise < 1 ? RAISE[0] + (RAISE[1] - RAISE[0]) * this.raise : AIMED_AT, seconds, 0.08);
    } else if (held === 'colibri' && (legs.current === 'Trotar' || legs.current === 'Saltar' || legs.current === 'Reposo')) {
      torso.play(legs.current, legs.current === 'Saltar' ? TAKEOFF + Math.min(fighter.airTime, AIRBORNE) : this.rested, seconds);
    } else torso.play(aim, 0, seconds);
  }

  // Leans the torso towards where the character aims, spread over the three vertebrae.
  private bend(seconds: number): void {
    const { fighter } = this;
    const { hips, spine, spine1, spine2 } = this.bones;
    this.clock += seconds;
    this.pushed += seconds;
    if (fighter.hurtAge < seconds * 1.5 && this.pushed > 1 && fighter.blastAge > 0.1) {
      this.pushed = 0;
      this.pushedFrom = fighter.hurtAngle - fighter.facing;
    }
    const alive = fighter.alive && (!fighter.dodge.active || this.steady);
    const share = alive ? this.raise : 0;
    const pitch = THREE.MathUtils.clamp(fighter.look.pitch + fighter.kick.pitch * 0.6, -LOOK_DOWN, LOOK_UP) * share;
    const off = Math.atan2(Math.sin(fighter.look.yaw - fighter.facing), Math.cos(fighter.look.yaw - fighter.facing));
    const twist = THREE.MathUtils.clamp(off, -TWIST, TWIST) * share;
    const flinch = alive && this.pushed < FLINCH ? Math.sin((Math.PI * this.pushed) / FLINCH) * 0.2 : 0;
    const breath = alive ? Math.sin(this.clock * 1.1) * 0.008 : 0;
    const part = new THREE.Quaternion()
      .setFromAxisAngle(UP, twist / 3)
      .multiply(new THREE.Quaternion().setFromAxisAngle(SIDE, (pitch + breath + flinch * Math.cos(this.pushedFrom)) / 3))
      .multiply(new THREE.Quaternion().setFromAxisAngle(FRONT, (flinch * Math.sin(this.pushedFrom)) / 3));
    // Blending leaves the first vertebra without the hip rotation. Here it gets its place back.
    const world = hips.quaternion.clone();
    const first = part.clone().multiply(spine.quaternion);
    spine.quaternion.copy(world.clone().invert().multiply(first));
    world.copy(first);
    for (const bone of [spine1, spine2]) {
      const next = part.clone().multiply(world).multiply(bone.quaternion);
      bone.quaternion.copy(world.invert().multiply(next));
      world.copy(next);
    }
  }

  private holdGuns(): void {
    const { fighter, kit, bones } = this;
    if (!fighter.alive) return;
    const { swap, held, stored, reload } = fighter;
    const put = (gun: Gun, parent: THREE.Object3D, matrix: THREE.Matrix4) => {
      if (gun.root.parent !== parent) parent.add(gun.root);
      gun.root.matrix.copy(matrix);
      gun.root.matrixWorldNeedsUpdate = true;
    };
    const matrix = new THREE.Matrix4();
    if (swap) {
      const change = kit.changes.get(`${swap.from}-${swap.to}`)!;
      const { time } = swap;
      if (time < DRAW) put(this.guns[swap.to], bones.spine, change.drawnBySpine.at(time, matrix));
      else put(this.guns[swap.to], bones.hand, change.drawnByHand.at(time, matrix));
      if (time < HANDS_CHANGE) put(this.guns[swap.from], bones.hand, change.putByHand.at(time, matrix));
      else put(this.guns[swap.from], bones.spine, change.putBySpine.at(time, matrix));
    } else {
      put(this.guns[held], bones.hand, kit.grips[held]);
      put(this.guns[stored], bones.spine, kit.holsters[stored]);
    }
    this.guns[stored].setLoad(null);
    this.guns[held].setLoad(reload === null ? null : kit.loads[held].at(reload, matrix));
    this.guns[held].update(fighter.shotAge);
  }

  private change(fallen: boolean): void {
    this.fallen = fallen;
    if (!fallen) {
      this.risen = 0;
      this.loose.length = 0;
      this.smoothY = NaN;
      return;
    }
    const { fighter } = this;
    const force = fighter.blown ? 2.2 : 1;
    for (const [i, name] of ([fighter.held, fighter.stored] as const).entries()) {
      const gun = this.guns[name];
      const { matrixWorld } = gun.root;
      gun.root.removeFromParent();
      gun.root.matrix.copy(this.root.matrixWorld).invert().multiply(matrixWorld);
      this.root.add(gun.root);
      gun.setLoad(null);
      const turn = Math.random() * Math.PI * 2;
      this.loose.push({ gun, speed: new THREE.Vector3(Math.cos(turn) * 0.7 * force, (i ? 0.4 : 1.3) * force, Math.sin(turn) * 0.7 * force), spin: 5 });
    }
  }

  private dropGuns(seconds: number): void {
    const place = new THREE.Vector3();
    const turn = new THREE.Quaternion();
    const size = new THREE.Vector3();
    for (const item of this.loose) {
      if (item.spin === 0) continue;
      const { root } = item.gun;
      root.matrix.decompose(place, turn, size);
      item.speed.y -= GRAVITY * 0.6 * seconds;
      place.addScaledVector(item.speed, seconds);
      // When it falls, it comes to rest on its side.
      const flat = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-item.speed.z, item.speed.x)).multiply(new THREE.Quaternion().setFromAxisAngle(FRONT, Math.PI / 2));
      turn.slerp(flat, 1 - Math.exp(-item.spin * seconds));
      if (place.y < 0.06) {
        place.y = 0.06;
        item.speed.multiplyScalar(0.5);
        item.speed.y = Math.abs(item.speed.y) > 0.6 ? Math.abs(item.speed.y) * 0.4 : 0;
        if (item.speed.length() < 0.05 && turn.angleTo(flat) < 0.05) item.spin = 0;
      }
      root.matrix.compose(place, turn, UNIT);
      root.updateMatrixWorld(true);
    }
  }

  // The hit zones and the muzzle follow the bones.
  private share(): void {
    const { pose } = this.fighter;
    const { head, top, neck } = this.bones;
    const read = (item: THREE.Object3D, out: Point) => {
      const { elements } = item.matrixWorld;
      [out[0], out[1], out[2]] = [elements[12], elements[13], elements[14]];
    };
    const crown: Point = [0, 0, 0];
    read(head, pose.head);
    read(top, crown);
    for (const i of [0, 1, 2] as const) pose.head[i] += (crown[i] - pose.head[i]) * 0.45;
    read(neck, pose.neck);
    read(this.guns[this.fighter.held].exit, pose.muzzle);
    pose.live = this.fighter.alive;
  }
}
