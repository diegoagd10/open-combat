import { GRAVITY, type Body } from './physics';

export const DODGE = {
  tapWindow: 0.25,
  distance: 3,
  cooldown: 1,
  takeoff: 0.16,
  landing: 0.44,
  duration: 0.62,
};

// The player's hop. It leaves the ground at once, keeps the speed it had and can be repeated on every press.
export const HOP = {
  speed: 7,
  takeoff: 0.05,
  landing: 0.39,
  duration: 0.5,
  // Where the animation starts, without the long crouch before the jump.
  skip: 0.08,
};

export type Side = -1 | 1;

const TAKEOFF_SHARE = 0.18;
const LANDING_SHARE = 0.84;

function smoothSpan(from: number, to: number, slopeFrom: number, slopeTo: number, span: number, u: number): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    from * (2 * u3 - 3 * u2 + 1) +
    slopeFrom * span * (u3 - 2 * u2 + u) +
    to * (3 * u2 - 2 * u3) +
    slopeTo * span * (u3 - u2)
  );
}

export function dodgeProgress(time: number): number {
  const { takeoff, landing, duration } = DODGE;
  const airSpeed = (LANDING_SHARE - TAKEOFF_SHARE) / (landing - takeoff);
  if (time <= 0) return 0;
  if (time >= duration) return 1;
  if (time < takeoff) return smoothSpan(0, TAKEOFF_SHARE, 0, airSpeed, takeoff, time / takeoff);
  if (time < landing) return TAKEOFF_SHARE + airSpeed * (time - takeoff);
  const span = duration - landing;
  return smoothSpan(LANDING_SHARE, 1, airSpeed, 0, span, (time - landing) / span);
}

// Reconoce dos toques seguidos de la misma tecla de lado.
export class DoubleTap {
  private side: Side | 0 = 0;
  private time = -Infinity;

  tap(side: Side, seconds: number): boolean {
    const doubled = side === this.side && seconds - this.time <= DODGE.tapWindow;
    this.side = doubled ? 0 : side;
    this.time = seconds;
    return doubled;
  }

  forget(): void {
    this.side = 0;
  }
}

export class Dodge {
  private side: Side = 1;
  private directionX = 0;
  private directionZ = 0;
  private time = Infinity;
  private wait = 0;
  private quick = false;
  private from = 0;

  get direction(): Side {
    return this.side;
  }

  // Seconds of the animation, which was made with the times of DODGE.
  get elapsed(): number {
    const { time } = this;
    if (!this.quick) return time;
    const span = (from: number, to: number, start: number, end: number) => start + ((end - start) * (time - from)) / (to - from);
    if (time < HOP.takeoff) return span(0, HOP.takeoff, HOP.skip, DODGE.takeoff);
    if (time < HOP.landing) return span(HOP.takeoff, HOP.landing, DODGE.takeoff, DODGE.landing);
    return span(HOP.landing, HOP.duration, DODGE.landing, DODGE.duration);
  }

  get active(): boolean {
    return this.time < (this.quick ? HOP.duration : DODGE.duration);
  }

  get share(): number {
    return Math.min(1, this.time / (this.quick ? HOP.duration : DODGE.duration));
  }

  // From 0 to 1 while a hop lands and the normal walk takes over.
  get landed(): number {
    return this.quick ? Math.min(1, Math.max(0, (this.time - HOP.landing) / (HOP.duration - HOP.landing))) : 0;
  }

  // `from` is the speed it already has towards that side.
  hop(side: Side, heading: number, body: Body, from: number): boolean {
    if (this.active || !body.grounded) return false;
    this.wait = 0;
    this.start(side, heading, body);
    this.wait = 0;
    this.quick = true;
    this.from = Math.max(0, from);
    return true;
  }

  start(side: Side, heading: number, body: Body): boolean {
    if (this.active || this.wait > 0 || !body.grounded) return false;
    this.side = side;
    this.directionX = side * Math.cos(heading);
    this.directionZ = -side * Math.sin(heading);
    this.time = 0;
    this.quick = false;
    this.wait = DODGE.cooldown;
    return true;
  }

  reset(): void {
    this.time = Infinity;
    this.wait = 0;
  }

  advance(seconds: number, body: Body): { x: number; z: number } {
    const before = this.time;
    this.time += seconds;
    if (this.quick) {
      if (before < HOP.takeoff && this.time >= HOP.takeoff && body.grounded) {
        body.verticalSpeed = (GRAVITY * (HOP.landing - HOP.takeoff)) / 2;
        body.grounded = false;
      }
      const speed = this.from + (HOP.speed - this.from) * Math.min(1, this.time / HOP.takeoff);
      return { x: this.directionX * speed, z: this.directionZ * speed };
    }
    if (before < DODGE.takeoff && this.time >= DODGE.takeoff && body.grounded) {
      body.verticalSpeed = (GRAVITY * (DODGE.landing - DODGE.takeoff)) / 2;
      body.grounded = false;
    }
    const speed = seconds > 0 ? (DODGE.distance * (dodgeProgress(this.time) - dodgeProgress(before))) / seconds : 0;
    return { x: this.directionX * speed, z: this.directionZ * speed };
  }

  rest(seconds: number): void {
    this.wait = Math.max(0, this.wait - seconds);
  }
}
