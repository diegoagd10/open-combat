import { GRAVITY, type Body } from './physics';

export const DODGE = {
  tapWindow: 0.25,
  distance: 3,
  cooldown: 1,
  takeoff: 0.16,
  landing: 0.44,
  duration: 0.62,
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

  get direction(): Side {
    return this.side;
  }

  get elapsed(): number {
    return this.time;
  }

  get active(): boolean {
    return this.time < DODGE.duration;
  }

  start(side: Side, heading: number, body: Body): boolean {
    if (this.active || this.wait > 0 || !body.grounded) return false;
    this.side = side;
    this.directionX = side * Math.cos(heading);
    this.directionZ = -side * Math.sin(heading);
    this.time = 0;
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
