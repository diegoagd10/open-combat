import type { Fighter } from './combatiente';

const RADIANS = Math.PI / 180;

// A place in the body: share of the height, metres ahead and metres to the right.
type Spot = readonly [up: number, ahead: number, aside: number];

// Where the head and the neck are in each posture. Measured on the drawn bodies, and the same for every character.
const STANCES = {
  standing: { head: [0.867, 0.09, 0.06], neck: [0.79, 0.02, 0] },
  crouched: { head: [0.66, 0.02, 0.06], neck: [0.58, -0.05, 0] },
  sneaking: { head: [0.71, 0.11, 0.04], neck: [0.65, 0.04, 0] },
  walking: { head: [0.86, 0.13, 0.03], neck: [0.785, 0.05, 0] },
  sprinting: { head: [0.76, 0.25, 0.01], neck: [0.69, 0.17, 0] },
  flying: { head: [0.935, 0.12, 0.12], neck: [0.84, 0.04, 0.05] },
  landing: { head: [0.68, 0.09, 0.12], neck: [0.63, 0.02, 0.05] },
  hoppingRight: { head: [0.785, 0.06, 0.08], neck: [0.715, 0.01, 0.03] },
  hoppingLeft: { head: [0.81, -0.05, 0.19], neck: [0.735, -0.07, 0.12] },
  landedRight: { head: [0.73, 0.09, 0.03], neck: [0.66, 0.02, 0] },
  landedLeft: { head: [0.72, 0.02, 0.24], neck: [0.65, -0.03, 0.15] },
} as const satisfies Record<string, { head: Spot; neck: Spot }>;

// How fast the body goes from one posture to the next, in shares per second.
const CHANGE = 10;
// Seconds bent after a jump, and to raise and lower the weapon.
const LANDING = 0.25;
const RAISE = 0.16;
const LOWER = 0.3;
// Share of a hop after which the legs bend to land.
const HOPPED = 0.68;
// To look up and down with the weapon raised, the body bends at the waist, this far below the head.
const WAIST = 0.47;
const UP = 50 * RADIANS;
const DOWN = 40 * RADIANS;

// Where the rules put the head and the neck. Nothing here looks at the drawing, so a match without one is the same match.
export class Posture {
  private head: Spot = STANCES.standing.head;
  private neck: Spot = STANCES.standing.neck;
  private raised = 0;
  private landed = Infinity;
  private flying = false;

  constructor(private readonly fighter: Fighter) {}

  reset(): void {
    ({ head: this.head, neck: this.neck } = STANCES.standing);
    this.raised = 0;
    this.landed = Infinity;
    this.flying = false;
  }

  step(seconds: number): void {
    const { fighter } = this;
    const flying = !fighter.body.grounded && fighter.airTime > 0.05 && !fighter.dodge.active;
    this.landed = this.flying && !flying ? 0 : this.landed + seconds;
    this.flying = flying;
    const raising = fighter.engaged || fighter.intent.fire;
    this.raised = Math.min(1, Math.max(0, this.raised + (raising ? seconds / RAISE : -seconds / LOWER)));
    const { head, neck } = STANCES[this.stance];
    const share = 1 - Math.exp(-CHANGE * seconds);
    const towards = (from: Spot, to: Spot): Spot => [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, from[2] + (to[2] - from[2]) * share];
    this.head = towards(this.head, head);
    this.neck = towards(this.neck, neck);
  }

  // Metres above the feet, ahead and to the right.
  get crown(): Spot {
    return this.bend(this.head);
  }

  get nape(): Spot {
    return this.bend(this.neck);
  }

  private get stance(): keyof typeof STANCES {
    const { fighter, flying } = this;
    const speed = Math.hypot(fighter.velocity.x, fighter.velocity.z);
    const { dodge } = fighter;
    if (dodge.active && !fighter.leaping) {
      const down = dodge.share > HOPPED;
      if (dodge.direction > 0) return down ? 'landedRight' : 'hoppingRight';
      return down ? 'landedLeft' : 'hoppingLeft';
    }
    if (flying || dodge.active) return 'flying';
    if (fighter.crouched) return speed < 0.35 ? 'crouched' : 'sneaking';
    if (speed < 0.35) return this.landed < LANDING ? 'landing' : 'standing';
    if (fighter.sprinting && speed > 5) return 'sprinting';
    // With the weapon raised it walks leaning a little.
    return this.raised > 0.5 ? 'walking' : 'standing';
  }

  private bend([share, ahead, aside]: Spot): Spot {
    const { look, kick, height } = this.fighter;
    const pitch = Math.min(UP, Math.max(-DOWN, look.pitch + kick.pitch * 0.6)) * this.raised;
    const waist = this.head[0] * height - WAIST;
    const above = share * height - waist;
    // Looking up, the back also straightens, so the head goes down less.
    const drop = Math.cos(pitch > 0 ? pitch / 2 : pitch);
    return [waist + above * drop + ahead * Math.sin(pitch), ahead * Math.cos(pitch) - above * Math.sin(pitch), aside];
  }
}
