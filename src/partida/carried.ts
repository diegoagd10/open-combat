import * as THREE from 'three';
import { Cloth } from '../flag/cloth';
import { TEAMS, type TeamName } from './datos';
import type { Figure } from './figura';

// Metres. `butt` is how much of the pole goes into the holder.
const POLE = { length: 1.24, butt: 0.06, radius: 0.017 };
const SHEET = { width: 0.9, height: 0.57 };
// Place of the holder over the back, above the weapon on it. It also leaves room for the plate.
const HOLDER = { up: 0.125, right: 0.06, plate: 0.02 };
const LEAN = { back: 0.1, left: 0.14 };
// The body leans a lot in a sprint. The pole takes half of it, so the flag stays above the head.
const STIFF = 0.5;
const FOLLOW = 16;
const TURN = 5;
const WIND = new THREE.Vector3(-1.6, 0, 0.5);
const DRAFT = 0.8;
const SPEED = { rest: 1.5, least: 3, most: 7.5 };
// The player's own flag stays on the left of the view, off the crosshair. From straight left, in radians:
// the middle of where it can stream, a little to the front, and how far it can go to each side of that.
const VIEW = { middle: -0.1, reach: 0.7 };
const GLOW = 0.5;
const UP = new THREE.Vector3(0, 1, 0);

export class Sheet extends THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
  readonly cloth: Cloth;

  constructor(width: number, height: number, material: THREE.Material) {
    super(new THREE.BufferGeometry(), material);
    this.name = 'FlagCloth';
    this.frustumCulled = false;
    const cloth = (this.cloth = new Cloth(width, height, 12, 8));
    const moving = (data: Float32Array) => new THREE.BufferAttribute(data, 3).setUsage(THREE.DynamicDrawUsage);
    this.geometry.setAttribute('position', moving(cloth.positions));
    this.geometry.setAttribute('normal', moving(cloth.normals));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(cloth.uvs, 2));
    this.geometry.setIndex(new THREE.BufferAttribute(cloth.indices, 1));
  }

  settle(steps: number): void {
    for (let i = 0; i < steps; i++) this.cloth.step();
  }

  update(seconds: number): void {
    this.cloth.update(seconds);
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
  }
}

/** The flag on the back of the player who carries it, in a holder that moves with the chest. */
export class CarriedFlag {
  readonly root = new THREE.Group();
  private readonly pole = new THREE.Group();
  private readonly sheet: Sheet;
  private bearer: Figure | null = null;
  // Where the cloth streams to, in the world. It stays there when the body turns.
  private readonly heading = new THREE.Vector3();

  constructor(team: TeamName, map: THREE.Texture) {
    const { length, butt, radius } = POLE;
    this.sheet = new Sheet(SHEET.width, SHEET.height, new THREE.MeshStandardMaterial({
      map, side: THREE.DoubleSide, roughness: 0.85, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: GLOW,
    }));
    this.sheet.position.y = length - butt - 0.02;
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9a25a, metalness: 0.7, roughness: 0.35 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x23262e, metalness: 0.4, roughness: 0.6 });
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, radius, length, 10).translate(0, length / 2 - butt, 0), brass);
    stick.name = 'FlagPole';
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.05).translate(0, length - butt + 0.05, 0), new THREE.MeshBasicMaterial({ color: TEAMS[team].color }));
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.09).translate(0.035, 0.05, 0), steel);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.07, 12).translate(0, -0.045, 0), steel);
    const clamps = [0, 0.13].map((y) => new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.045, 12).translate(0, y, 0), steel));
    this.pole.add(this.sheet, stick, tip, plate, cup, ...clamps);
    this.pole.traverse((item) => {
      item.castShadow = item.receiveShadow = true;
    });
    this.root.add(this.pole);
    this.root.visible = false;
    this.sheet.settle(60);
  }

  leave(): void {
    this.bearer = null;
    this.root.visible = false;
  }

  carry(figure: Figure, seconds: number): void {
    const fresh = this.bearer !== figure;
    this.bearer = figure;
    this.root.visible = figure.root.visible;
    const { pole } = this;
    const place = new THREE.Vector3();
    const chest = new THREE.Quaternion();
    figure.chest(place, chest);
    pole.position.set(-figure.depth - HOLDER.plate, HOLDER.up, HOLDER.right).applyQuaternion(chest).add(place);

    // The chest looks along its x axis.
    const ahead = new THREE.Vector3(1, 0, 0).applyQuaternion(chest);
    const lean = new THREE.Quaternion().setFromEuler(new THREE.Euler(-LEAN.left, 0, LEAN.back));
    const upright = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-ahead.z, ahead.x)).multiply(lean);
    const goal = chest.multiply(lean).slerp(upright, STIFF);
    pole.quaternion.slerp(goal, fresh ? 1 : 1 - Math.exp(-FOLLOW * seconds));
    this.stream(figure, seconds, fresh);
  }

  // The cloth streams with the air that the player feels: the wind and their own speed.
  private stream({ fighter }: Figure, seconds: number, fresh: boolean): void {
    const { sheet, pole } = this;
    const { velocity, look, human } = fighter;
    const air = new THREE.Vector3(WIND.x - velocity.x * DRAFT, 0, WIND.z - velocity.z * DRAFT);
    const speed = air.length();
    if (human) {
      const left = new THREE.Vector3(-Math.cos(look.yaw), 0, Math.sin(look.yaw));
      const behind = new THREE.Vector3(Math.sin(look.yaw), 0, Math.cos(look.yaw));
      const out = Math.atan2(air.dot(behind), air.dot(left)) - VIEW.middle;
      const angle = VIEW.middle + THREE.MathUtils.clamp(Math.atan2(Math.sin(out), Math.cos(out)), -VIEW.reach, VIEW.reach);
      air.copy(left).multiplyScalar(Math.cos(angle)).addScaledVector(behind, Math.sin(angle));
    }
    const back = pole.quaternion.clone().invert();
    const angleOf = (way: THREE.Vector3) => {
      const { x, z } = way.clone().applyQuaternion(back);
      return Math.atan2(-z, x);
    };
    const wanted = angleOf(air);
    const now = fresh ? wanted : angleOf(this.heading);
    const turn = Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now)) * (1 - Math.exp(-TURN * seconds));
    sheet.cloth.turn(turn);
    sheet.rotation.y = now + turn;
    this.heading.set(1, 0, 0).applyQuaternion(sheet.quaternion).applyQuaternion(pole.quaternion);
    sheet.cloth.wind.speed = THREE.MathUtils.clamp(speed + SPEED.rest, SPEED.least, SPEED.most);
    sheet.update(seconds);
  }
}
