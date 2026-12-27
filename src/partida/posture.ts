import { DODGE } from '../dodge';
import type { Fighter } from './combatiente';
import { CHARACTERS, SPEEDS, type CharacterName } from './datos';
import measured from './heads.json';

const RADIANS = Math.PI / 180;

// A place in the body, in metres: above the feet, ahead and to the right.
export type Spot = readonly [up: number, ahead: number, aside: number];

// Metres per second and seconds of each cycle, so the feet do not slide.
export const GAITS = {
  Sigilo: { pace: SPEEDS.crouch, cycle: 7 / 6 },
  Caminar: { pace: SPEEDS.aimForward, cycle: 0.9 },
  Retroceder: { pace: SPEEDS.aimSide, cycle: 11 / 15 },
  CaminarIzquierda: { pace: SPEEDS.aimSide, cycle: 11 / 15 },
  CaminarDerecha: { pace: SPEEDS.aimSide, cycle: 11 / 15 },
  Trotar: { pace: SPEEDS.jog, cycle: 2 / 3 },
  Esprintar: { pace: SPEEDS.sprint, cycle: 0.9 },
} as const;
export type Gait = keyof typeof GAITS;

// Below this speed the legs stand still.
export const MOVING = 0.35;

// The walk that fits how the body moves, and whether the feet go backwards.
export function gait({ velocity, facing, crouched, sprinting }: Fighter): { name: Gait; way: 1 | -1 } {
  const speed = Math.hypot(velocity.x, velocity.z);
  const ahead = -velocity.x * Math.sin(facing) - velocity.z * Math.cos(facing);
  const aside = velocity.x * Math.cos(facing) - velocity.z * Math.sin(facing);
  if (crouched) return { name: 'Sigilo', way: ahead < -0.1 ? -1 : 1 };
  if (sprinting && speed > 5) return { name: 'Esprintar', way: 1 };
  if (speed > 2.6) return { name: 'Trotar', way: 1 };
  if (Math.abs(aside) > Math.abs(ahead) * 1.2) return { name: aside > 0 ? 'CaminarDerecha' : 'CaminarIzquierda', way: 1 };
  return { name: ahead < 0 ? 'Retroceder' : 'Caminar', way: 1 };
}

// For each character, with a light or a heavy weapon: where the head and the neck are along each posture, in millimetres.
// Made by scripts/heads.mjs from the drawn bodies.
type Track = readonly (readonly number[])[];
const TRACKS = measured as unknown as Record<CharacterName, Record<'light' | 'heavy', Record<string, Track>>>;

const LANDING = 0.6;
const FLIGHT = 0.8;
// Seconds to go from one posture to another, and to raise and lower the weapon.
const CHANGE = 0.15;
const QUICK = 0.08;
const CLIMB = 18;
const RAISE = 0.16;
const LOWER = 0.3;
// To look up and down with the weapon raised, the body bends at the waist, this far below the head.
const WAIST = 0.47;
const UP = 50 * RADIANS;
const DOWN = 40 * RADIANS;

const plainly = (name: string) => name.replace(' aiming', '');
const isGait = (name: string) => plainly(name) in GAITS;
const change = (name: string) => (/^(hopping|flying|landing|leaping)/.test(name) ? QUICK : CHANGE);
// The measured jumps and hops already begin on the way out of these postures.
const follows = (from: string, to: string) => (to.startsWith('landing') ? from.startsWith('flying') : /^(hopping|flying)/.test(to) ? from.startsWith('standing') : to === 'leaping' && from === 'Trotar');
const mix = (from: readonly number[], to: readonly number[], share: number) => from.map((value, i) => value + (to[i] - value) * share);

// Where the rules put the head and the neck. Nothing here looks at the drawing, so a match without one is the same match.
export class Posture {
  // The posture and how much of it has passed, from 0 to 1.
  name = 'standing';
  progress = 0;
  // Seconds in this posture.
  age = 0;
  private phase = 0;
  private raised = 0;
  // Height of the feet. On a kerb or after a jump they reach the ground little by little.
  private feet = NaN;
  private landed = Infinity;
  private flying = false;
  // Where it came from: a walk that goes on during the change, or a place.
  private from: string | readonly number[] | null = null;
  private now: readonly number[] | null = null;

  constructor(private readonly fighter: Fighter) {}

  reset(): void {
    this.name = 'standing';
    this.progress = this.age = this.phase = this.raised = 0;
    this.feet = NaN;
    this.landed = Infinity;
    this.flying = false;
    this.from = this.now = null;
  }

  step(seconds: number): void {
    const { fighter } = this;
    const { body, before } = fighter;
    this.feet = body.grounded && Math.abs(this.feet - body.y) < 1 ? body.y + (this.feet - body.y) * Math.exp(-CLIMB * seconds) : before.y;
    const raising = fighter.engaged || fighter.intent.fire;
    this.raised = Math.min(1, Math.max(0, this.raised + (raising ? seconds / RAISE : -seconds / LOWER)));
    const [name, progress] = this.choose(seconds);
    this.age += seconds;
    if (name !== this.name) {
      this.from = this.settled && follows(this.name, name) ? null : this.settled && isGait(this.name) && isGait(name) ? this.name : this.places;
      this.age = seconds;
    }
    this.name = name;
    this.progress = progress;
    this.now = null;
  }

  get head(): Spot {
    const [up, ahead, aside] = this.places;
    return this.bend(up, ahead, aside);
  }

  get neck(): Spot {
    const [, , , up, ahead, aside] = this.places;
    return this.bend(up, ahead, aside);
  }

  // The same choice as the legs of the figure.
  private choose(seconds: number): [name: string, progress: number] {
    const { fighter } = this;
    const { body, dodge, velocity } = fighter;
    const aiming = this.raised > 0.5 ? ' aiming' : '';
    if (fighter.leaping) return ['leaping', dodge.share];
    if (dodge.active) {
      // The player keeps aiming during a hop, so the torso does not sway.
      return [`hopping ${dodge.direction > 0 ? 'right' : 'left'}${fighter.human && fighter.intent.aim ? ' aiming' : ''}`, Math.min(1, dodge.elapsed / DODGE.duration)];
    }
    const flying = !body.grounded && fighter.airTime > 0.05;
    this.landed = this.flying && !flying ? 0 : this.landed + seconds;
    this.flying = flying;
    if (flying) return [`flying${aiming}`, Math.min(1, fighter.airTime / FLIGHT)];
    const speed = Math.hypot(velocity.x, velocity.z);
    if (speed < MOVING) {
      this.phase = 0;
      if (fighter.crouched) return [`crouched${aiming}`, 0];
      return this.landed < LANDING ? [`landing${aiming}`, this.landed / LANDING] : [`standing${aiming}`, 0];
    }
    const { name, way } = gait(fighter);
    const { pace } = GAITS[name];
    // Luz walks with a slightly longer step.
    const cycle = name === 'Caminar' && CHARACTERS[fighter.character].moves === 'luz' ? 14 / 15 : GAITS[name].cycle;
    this.phase = (this.phase + (way * seconds * Math.min(speed, 9)) / pace / cycle + 1) % 1;
    return [name === 'Esprintar' ? name : name + aiming, this.phase];
  }

  // Head and neck, going from the previous posture to this one.
  private get places(): readonly number[] {
    if (this.now) return this.now;
    const { name, progress, age, from } = this;
    const place = this.along(name, progress);
    this.now = !from || this.settled ? place : mix(typeof from === 'string' ? this.along(from, progress) : from, place, age / change(name));
    return this.now;
  }

  private get settled(): boolean {
    return this.age >= change(this.name);
  }

  private along(name: string, progress: number): readonly number[] {
    const { fighter } = this;
    const tracks = TRACKS[fighter.character][fighter.held === 'colibri' ? 'light' : 'heavy'];
    const plain = plainly(name);
    const track = tracks[name] ?? tracks[plain] ?? tracks[`${plain} aiming`];
    const cyclic = isGait(name);
    const at = progress * (cyclic ? track.length : track.length - 1);
    const last = Math.min(track.length - 1, Math.floor(at));
    const next = cyclic ? (last + 1) % track.length : Math.min(track.length - 1, last + 1);
    return mix(track[last], track[next], at - last).map((value) => value / 1000);
  }

  private get lift(): number {
    const { body } = this.fighter;
    return body.grounded && Math.abs(this.feet - body.y) < 1 ? this.feet - body.y : 0;
  }

  private bend(up: number, ahead: number, aside: number): Spot {
    const { look, kick } = this.fighter;
    const pitch = Math.min(UP, Math.max(-DOWN, look.pitch + kick.pitch * 0.6)) * this.raised;
    const waist = this.places[0] - WAIST;
    // Looking up, the back also straightens, so the head goes down a little less.
    const drop = Math.cos(pitch > 0 ? pitch * 0.8 : pitch);
    return [waist + this.lift + (up - waist) * drop + ahead * Math.sin(pitch), ahead * Math.cos(pitch) - (up - waist) * Math.sin(pitch), aside];
  }
}
