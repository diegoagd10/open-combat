import type { Box } from '../geometry';
import { Dodge, type Side } from '../dodge';
import { JUMP_SPEED, PLAYER_HEIGHT, canStand, jump, move, type Body } from '../physics';
import { BLAST, CHARACTERS, CROUCH_DROP, RULES, SPEEDS, SWAP, TEAMS, THROW, WEAPONS, type CharacterName, type GrenadeName, type TeamName, type Weapon, type WeaponName } from './datos';
import type { Point } from './solidos';

const TURN = 14;
// Share of the asked speed that is left along a wall. Below the first value the fighter stops, above the second it slides freely.
const SLIDE = [0.18, 0.59] as const;
// How far the body may turn from where the player wants to go to where a wall takes it.
const LEAN = 40 * (Math.PI / 180);
const REACH = 0.45;
// A hop asked for a little early waits until the ground is reached.
const EARLY = 0.25;
const READY = 0.9;
const MEMORY = 64;
const RADIANS = Math.PI / 180;
// Shots are spaced in frames of 1/60 s. The margin avoids losing a frame to rounding.
const SLACK = 1e-6;

export interface Intent {
  forward: number;
  right: number;
  sprint: boolean;
  crouch: boolean;
  aim: boolean;
  fire: boolean;
  jump: boolean;
  dodge: Side | 0;
  reload: boolean;
  swap: boolean;
  grenade: boolean;
}

export const still = (): Intent => ({
  forward: 0, right: 0, sprint: false, crouch: false, aim: false, fire: false, jump: false, dodge: 0, reload: false, swap: false, grenade: false,
});

export type FighterEvent = 'jump' | 'land' | 'dodge' | 'reload' | 'reloadCancel' | 'swap' | 'empty' | 'toss';

export interface Toss {
  time: number;
  aimed: boolean;
}

export interface Lob {
  yaw: number;
  pitch: number;
  power: number;
}

export interface Swap {
  time: number;
  from: WeaponName;
  to: WeaponName;
}

const turnTo = (from: number, to: number, share: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * share;

export class Fighter {
  readonly body: Body = { x: 0, y: 0, z: 0, verticalSpeed: 0, grounded: true, height: PLAYER_HEIGHT };
  readonly before = { x: 0, y: 0, z: 0 };
  readonly velocity = { x: 0, z: 0 };
  readonly look = { yaw: 0, pitch: 0 };
  readonly kick = { yaw: 0, pitch: 0 };
  readonly dodge = new Dodge();
  readonly ammo: [number, number];
  readonly character: CharacterName;
  readonly height: number;
  // The figure writes these from the bones. Without a figure they are calculated from the posture.
  readonly pose = { live: false, head: [0, 0, 0] as Point, neck: [0, 0, 0] as Point, muzzle: [0, 0, 0] as Point };
  intent = still();
  facing = 0;
  slot: 0 | 1 = 0;
  // For the player, not the bots: stop at walls, hop without waiting, aim while hopping and reload while jogging.
  human = false;
  // Against a wall, so it cannot sprint.
  pressed = false;
  // Hopping towards where the body already runs, so it does not turn to the front and back.
  leaping = false;
  crouched = false;
  sprinting = false;
  airTime = 0;
  aim = 0;
  shotAge = Infinity;
  shots = 0;
  reload: number | null = null;
  swap: Swap | null = null;
  grenade: GrenadeName | null = null;
  grenades = 0;
  toss: Toss | null = null;
  lob: Lob | null = null;
  thrown = false;
  blastAge = Infinity;
  blastAngle = 0;
  blown = false;
  blind = 0;
  blindFor = 0;
  blindAge = Infinity;
  coughing = 0;
  health = RULES.health;
  calm = Infinity;
  lives = RULES.lives;
  dead: number | null = null;
  protection = 0;
  downs = 0;
  hurtAge = Infinity;
  hurtAngle = 0;
  heard: (event: FighterEvent) => void = () => undefined;
  private readonly launch = { x: 0, z: 0 };
  private pinned = false;
  private wait = 0;
  private ran = false;
  private asked: Side | 0 = 0;
  private askedFor = 0;
  private trigger = false;
  private loaded = false;
  private readonly trail = new Float32Array(MEMORY * 3);
  private ticks = 0;

  constructor(
    readonly id: number,
    readonly team: TeamName,
    readonly name: string,
    readonly weapons: readonly [WeaponName, WeaponName],
  ) {
    this.character = TEAMS[team].character;
    this.height = CHARACTERS[this.character].height;
    this.ammo = [WEAPONS[weapons[0]].magazine, WEAPONS[weapons[1]].magazine];
  }

  get held(): WeaponName {
    return this.weapons[this.slot];
  }

  get stored(): WeaponName {
    return this.weapons[this.slot ? 0 : 1];
  }

  get weapon(): Weapon {
    return WEAPONS[this.held];
  }

  get alive(): boolean {
    return this.dead === null;
  }

  get out(): boolean {
    return !this.alive && this.lives === 0;
  }

  get engaged(): boolean {
    return this.intent.aim || this.shotAge < READY;
  }

  get spread(): number {
    const { hip, aim, crouch } = this.weapon.spread;
    return hip + ((this.crouched ? crouch : aim) - hip) * this.aim;
  }

  get direction(): Point {
    const yaw = this.look.yaw + this.kick.yaw;
    const pitch = this.look.pitch + this.kick.pitch;
    return [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  }

  get eye(): Point {
    const { x, y, z } = this.body;
    return [x, y + this.height * 0.91 - (this.crouched ? CROUCH_DROP : 0), z];
  }

  get head(): Point {
    return this.pose.live ? this.pose.head : this.at(0.93, 0.08, 0);
  }

  get neck(): Point {
    return this.pose.live ? this.pose.neck : this.at(0.82, 0.05, 0);
  }

  get chest(): Point {
    const { x, y, z } = this.body;
    const neck = this.neck;
    return [(x + neck[0]) / 2, y + (neck[1] - y) * 0.85, (z + neck[2]) / 2];
  }

  get muzzle(): Point {
    if (this.pose.live && this.aim > 0.8) return this.pose.muzzle;
    const [dx, dy, dz] = this.direction;
    const [x, y, z] = this.at(0.8, 0, 0.12);
    return [x + dx * 0.6, y + dy * 0.6, z + dz * 0.6];
  }

  get dazed(): boolean {
    return this.blind > 0 || this.blastAge < BLAST.stun;
  }

  get hand(): Point {
    const { x, y, z } = this.body;
    const sin = Math.sin(this.look.yaw);
    const cos = Math.cos(this.look.yaw);
    return [x - sin * 0.35 - cos * 0.28, y + this.height * 0.98 - (this.crouched ? CROUCH_DROP : 0), z - cos * 0.35 + sin * 0.28];
  }

  private at(share: number, ahead: number, aside: number): Point {
    const { x, y, z } = this.body;
    const sin = Math.sin(this.facing);
    const cos = Math.cos(this.facing);
    return [x - sin * ahead + cos * aside, y + this.height * share - (this.crouched ? CROUCH_DROP : 0), z - cos * ahead - sin * aside];
  }

  // Where it was up to about a second ago, so the bots react late.
  past(seconds: number): Point {
    const back = Math.min(this.ticks - 1, Math.round(seconds * 60), MEMORY - 1);
    if (back < 0) return [this.body.x, this.body.y, this.body.z];
    const at = ((this.ticks - 1 - back) % MEMORY) * 3;
    return [this.trail[at], this.trail[at + 1], this.trail[at + 2]];
  }

  place(x: number, y: number, z: number, yaw: number): void {
    Object.assign(this.body, { x, y, z, verticalSpeed: 0, grounded: true, height: PLAYER_HEIGHT });
    Object.assign(this.before, { x, y, z });
    Object.assign(this.velocity, { x: 0, z: 0 });
    Object.assign(this.look, { yaw, pitch: 0 });
    Object.assign(this.kick, { yaw: 0, pitch: 0 });
    this.facing = yaw;
    this.intent = still();
    this.dodge.reset();
    this.ticks = 0;
    this.crouched = this.sprinting = this.trigger = false;
    this.airTime = this.aim = this.wait = 0;
    this.pose.live = false;
    this.toss = this.lob = null;
    this.thrown = this.pinned = false;
  }

  revive(x: number, y: number, z: number, yaw: number): void {
    this.place(x, y, z, yaw);
    this.health = RULES.health;
    this.calm = this.shotAge = this.hurtAge = Infinity;
    this.dead = this.reload = this.swap = null;
    this.blastAge = this.blindAge = Infinity;
    this.blown = false;
    this.blind = this.coughing = 0;
    this.grenades = this.grenade ? THROW.perLife : 0;
    this.slot = 0;
    this.ammo[0] = WEAPONS[this.weapons[0]].magazine;
    this.ammo[1] = WEAPONS[this.weapons[1]].magazine;
    this.protection = RULES.protection;
  }

  arm(grenade: GrenadeName | null): void {
    this.grenade = grenade;
    this.grenades = grenade ? THROW.perLife : 0;
  }

  dazzle(seconds: number): void {
    if (seconds <= this.blind) return;
    this.blind = this.blindFor = seconds;
    this.blindAge = 0;
  }

  blast(damage: number, angle: number, push: number): boolean {
    this.blastAge = 0;
    this.blastAngle = angle;
    if (!this.hurt(damage, angle)) return false;
    this.blown = true;
    this.launch.x = Math.sin(angle) * push;
    this.launch.z = Math.cos(angle) * push;
    this.body.verticalSpeed = BLAST.lift;
    this.body.grounded = false;
    return true;
  }

  hurt(damage: number, angle: number): boolean {
    this.health = Math.max(0, this.health - damage);
    this.calm = this.hurtAge = 0;
    this.hurtAngle = angle;
    if (this.health > 0) return false;
    this.dead = 0;
    this.lives--;
    this.sprinting = this.trigger = false;
    this.reload = this.swap = this.toss = this.lob = null;
    this.thrown = false;
    this.dodge.reset();
    this.body.height = PLAYER_HEIGHT;
    return true;
  }

  // Advances one step. Returns true if a shot is fired.
  step(seconds: number, solids: readonly Box[]): boolean {
    Object.assign(this.before, { x: this.body.x, y: this.body.y, z: this.body.z });
    this.shotAge += seconds;
    this.hurtAge += seconds;
    this.settle(seconds);
    this.suffer(seconds);
    if (this.dead !== null) {
      this.dead += seconds;
      this.velocity.x = this.velocity.z = 0;
      if (!this.body.grounded) move(this.body, this.launch.x, this.launch.z, seconds, solids);
      if (this.body.grounded) this.launch.x = this.launch.z = 0;
      return false;
    }
    this.protection = Math.max(0, this.protection - seconds);
    this.calm += seconds;
    if (this.calm > RULES.recoveryWait) this.health = Math.min(RULES.health, this.health + RULES.recoverySpeed * seconds);
    this.handle(seconds);
    this.walk(seconds, solids);
    return this.shoot(seconds);
  }

  private suffer(seconds: number): void {
    this.blastAge += seconds;
    this.blindAge += seconds;
    this.blind = Math.max(0, this.blind - seconds);
  }

  private throwing(seconds: number): void {
    const { intent } = this;
    if (!intent.grenade) this.pinned = false;
    if (!this.toss) {
      if (!intent.grenade || this.pinned || this.grenades === 0 || this.swap) return;
      this.pinned = true;
      this.cancelReload();
      this.toss = { time: 0, aimed: intent.aim };
      this.heard('toss');
      return;
    }
    const { toss } = this;
    const before = toss.time;
    const waiting = before <= THROW.hold;
    if (waiting && intent.aim && !toss.aimed) {
      this.toss = this.lob = null;
      return;
    }
    toss.aimed = intent.aim;
    toss.time += seconds;
    if (waiting && toss.time > THROW.hold && intent.grenade) toss.time = THROW.hold;
    if (before < THROW.release && toss.time >= THROW.release) {
      this.grenades--;
      this.thrown = true;
      this.protection = 0;
    }
    if (toss.time >= THROW.duration) this.toss = null;
  }

  private settle(seconds: number): void {
    const { recover } = this.weapon.recoil;
    if (this.shotAge < this.weapon.wait * (this.weapon.automatic ? 1.3 : 0.2)) return;
    const share = 1 - Math.exp((-3.5 / recover) * seconds);
    this.kick.yaw -= this.kick.yaw * share;
    this.kick.pitch -= this.kick.pitch * share;
  }

  private handle(seconds: number): void {
    const { intent, weapon } = this;
    this.throwing(seconds);
    const busy = this.reload !== null || this.swap !== null || this.toss !== null;
    if (intent.swap && !this.swap && !this.toss) {
      this.cancelReload();
      this.swap = { time: 0, from: this.held, to: this.stored };
      this.heard('swap');
    } else if (intent.reload && !busy && this.ammo[this.slot] < weapon.magazine) this.startReload();

    if (this.swap) {
      const before = this.swap.time;
      this.swap.time += seconds;
      if (before < SWAP.change && this.swap.time >= SWAP.change) {
        this.slot = this.slot ? 0 : 1;
        this.shotAge = Infinity;
        this.wait = 0;
        Object.assign(this.kick, { yaw: 0, pitch: 0 });
      }
      if (this.swap.time >= SWAP.duration) this.swap = null;
    }
    if (this.reload !== null) {
      this.reload += seconds;
      if (!this.loaded && this.reload >= weapon.loadedAt) {
        this.loaded = true;
        this.ammo[this.slot] = weapon.magazine;
      }
      if (this.reload >= weapon.reload) this.reload = null;
    }
    const raised = (intent.aim && !this.sprinting && this.reload === null && !this.swap && !this.toss && (this.human || !this.dodge.active)) as boolean;
    this.aim = Math.min(1, Math.max(0, this.aim + (raised ? seconds : -seconds) / weapon.aimTime));
  }

  private startReload(): void {
    this.reload = 0;
    this.loaded = false;
    this.heard('reload');
  }

  private cancelReload(): void {
    if (this.reload === null) return;
    this.reload = null;
    if (!this.loaded) this.heard('reloadCancel');
  }

  private walk(seconds: number, solids: readonly Box[]): void {
    const { body, intent, dodge, look } = this;
    if (this.human ? this.hop(seconds) : intent.dodge && dodge.start(intent.dodge, look.yaw, body)) {
      this.crouched = this.crouched && !canStand(body, solids);
      this.sprinting = false;
      this.heard('dodge');
    }
    const wantsUp = !intent.crouch || intent.sprint || intent.jump;
    if (!wantsUp && body.grounded && !dodge.active) this.crouched = true;
    else if (this.crouched && wantsUp && canStand(body, solids)) this.crouched = false;
    body.height = PLAYER_HEIGHT - (this.crouched ? CROUCH_DROP : 0);

    const length = Math.hypot(intent.forward, intent.right);
    const moving = length > 0.01;
    // A reload asked for in the middle of a sprint wins. Pressing sprint again cancels it.
    const loading = this.human && this.reload !== null && this.ran;
    this.ran = intent.sprint;
    this.sprinting =
      intent.sprint && !loading && intent.forward > 0.5 && !this.crouched && !intent.aim && !this.swap && !this.toss && !dodge.active && moving && !this.pressed;
    if (this.sprinting && this.reload !== null) this.cancelReload();

    const { x, y, z } = body;
    const wasGrounded = body.grounded;
    let heading: number | null = null;
    this.pressed = false;
    const forward = moving ? intent.forward / Math.max(1, length) : 0;
    const right = moving ? intent.right / Math.max(1, length) : 0;
    const [ahead, aside] = this.pace(forward);
    const sin = Math.sin(look.yaw);
    const cos = Math.cos(look.yaw);
    const speedX = right * cos * aside - forward * sin * ahead;
    const speedZ = -right * sin * aside - forward * cos * ahead;
    if (dodge.active) {
      const speed = dodge.advance(seconds, body);
      const { landed } = dodge;
      move(body, speed.x + (speedX - speed.x) * landed, speed.z + (speedZ - speed.z) * landed, seconds, solids);
    } else {
      dodge.rest(seconds);
      if (intent.jump && !(this.human && intent.dodge) && body.grounded && !this.crouched) {
        jump(body);
        this.heard('jump');
      }
      move(body, speedX, speedZ, seconds, solids);
      if (this.human && moving) {
        heading = Math.atan2(-speedX, -speedZ);
        if (wasGrounded && body.grounded && Math.abs(body.y - y) < 1e-3) this.press(x, z, speedX * seconds, speedZ * seconds, solids);
      }
    }
    if (!body.grounded) this.airTime = wasGrounded && body.verticalSpeed < JUMP_SPEED / 2 ? 0.3 : this.airTime + seconds;
    else if (!wasGrounded) {
      if (this.airTime > 0.35) this.heard('land');
      this.airTime = 0;
    }
    this.velocity.x = (body.x - x) / seconds;
    this.velocity.z = (body.z - z) / seconds;

    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    const travel = speed > 0.4 ? Math.atan2(-this.velocity.x, -this.velocity.z) : (heading ?? this.facing);
    const off = heading === null ? 0 : Math.atan2(Math.sin(travel - heading), Math.cos(travel - heading));
    const facesLook = this.engaged || intent.fire || this.toss !== null;
    if (!dodge.active || facesLook) this.leaping = false;
    const goal = this.leaping ? this.sideways(dodge.direction) : facesLook || dodge.active ? look.yaw : heading === null ? travel : heading + Math.min(LEAN, Math.max(-LEAN, off));
    this.facing = turnTo(this.facing, goal, 1 - Math.exp(-TURN * seconds));

    const at = (this.ticks++ % MEMORY) * 3;
    this.trail[at] = body.x;
    this.trail[at + 1] = body.y;
    this.trail[at + 2] = body.z;
  }

  private hop(seconds: number): boolean {
    const { body, intent, look, velocity } = this;
    this.askedFor = intent.dodge ? EARLY : this.askedFor - seconds;
    this.asked = intent.dodge || (this.askedFor > 0 ? this.asked : 0);
    if (!this.asked) return false;
    const from = this.asked * (velocity.x * Math.cos(look.yaw) - velocity.z * Math.sin(look.yaw));
    if (!this.dodge.hop(this.asked, look.yaw, body, from)) return false;
    this.leaping = !this.engaged && Math.cos(this.facing - this.sideways(this.asked)) > 0.5;
    this.asked = 0;
    return true;
  }

  private sideways(side: Side): number {
    return this.look.yaw - (side * Math.PI) / 2;
  }

  // Slows the drift along a wall the fighter walks straight into, unless a corner or a door is within reach.
  private press(x: number, z: number, askedX: number, askedZ: number, solids: readonly Box[]): void {
    const { body } = this;
    const asked = Math.hypot(askedX, askedZ);
    const movedX = body.x - x;
    const movedZ = body.z - z;
    const moved = Math.hypot(movedX, movedZ);
    const kept = (movedX * askedX + movedZ * askedZ) / (asked * asked);
    if (kept >= SLIDE[1]) return;
    if (moved > 1e-4) {
      const probe = { ...body };
      move(probe, (movedX / moved) * REACH, (movedZ / moved) * REACH, 1, solids);
      const fromX = probe.x;
      const fromZ = probe.z;
      move(probe, (askedX / asked) * REACH, (askedZ / asked) * REACH, 1, solids);
      const free = ((probe.x - fromX) * askedX + (probe.z - fromZ) * askedZ) / (asked * REACH);
      if (free > SLIDE[1]) return;
    }
    const t = Math.max(0, (kept - SLIDE[0]) / (SLIDE[1] - SLIDE[0]));
    const share = t * t * (3 - 2 * t);
    body.x = x + movedX * share;
    body.z = z + movedZ * share;
    this.pressed = share < 0.5;
    if (this.pressed) this.sprinting = false;
  }

  private pace(forward: number): [ahead: number, aside: number] {
    if (this.crouched) return [SPEEDS.crouch, SPEEDS.crouch];
    if (this.sprinting) return [SPEEDS.sprint, SPEEDS.sprint];
    if (this.toss) return [forward > 0 ? SPEEDS.jog : SPEEDS.aimSide, SPEEDS.aimSide];
    if (this.engaged || this.intent.fire) return [forward > 0 ? SPEEDS.aimForward : SPEEDS.aimSide, SPEEDS.aimSide];
    if (this.human && this.reload !== null && this.intent.sprint) return [SPEEDS.jog, SPEEDS.jog];
    if (this.reload !== null || this.swap) return [SPEEDS.busy, SPEEDS.busy];
    return [SPEEDS.jog, SPEEDS.jog];
  }

  private shoot(seconds: number): boolean {
    const { intent, weapon } = this;
    this.wait = Math.max(0, this.wait - seconds);
    const pulled = intent.fire && (weapon.automatic || !this.trigger);
    // A click during the wait is kept while it stays pressed.
    const blocked = this.sprinting || this.toss !== null || this.dodge.active || (this.swap !== null && this.swap.time < SWAP.ready);
    if (!pulled) {
      this.trigger = intent.fire;
      return false;
    }
    if (blocked || this.wait > SLACK) return false;
    if (this.reload !== null) {
      if (!this.loaded) return false;
      this.reload = null;
    }
    if (this.ammo[this.slot] === 0) {
      if (!this.trigger) this.heard('empty');
      this.trigger = true;
      this.startReload();
      return false;
    }
    this.swap = null;
    this.trigger = true;
    this.ammo[this.slot]--;
    this.wait = weapon.wait;
    this.shotAge = 0;
    this.shots++;
    this.protection = 0;
    return true;
  }

  recoil(random: () => number): void {
    const { up, side } = this.weapon.recoil;
    this.kick.pitch += up * RADIANS;
    const limit = side * RADIANS;
    this.kick.yaw = Math.min(limit, Math.max(-limit, this.kick.yaw + (random() - 0.5) * limit));
  }
}
