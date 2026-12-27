import type { Fighter } from './combatiente';
import { SWAP, THROW, type WeaponName } from './datos';

// What the hands do. They do one thing at a time, so there is always exactly one state.
export abstract class HandsState {
  time = 0;

  get blocksShots(): boolean {
    return false;
  }

  // The next state for what the fighter asks, or this one if it stays.
  ask(_fighter: Fighter): HandsState {
    return this;
  }

  advance(_fighter: Fighter, seconds: number): HandsState {
    this.time += seconds;
    return this;
  }

  enter(_fighter: Fighter): void {}

  leave(_fighter: Fighter): void {}
}

const wantsThrow = ({ intent, hands, grenades }: Fighter) => intent.grenade && hands.pinReady && grenades > 0;

export class Ready extends HandsState {
  override ask(fighter: Fighter): HandsState {
    const { intent, ammo, slot, weapon } = fighter;
    if (wantsThrow(fighter)) return new Throwing(intent.aim);
    if (intent.swap) return new Swapping(fighter.held, fighter.stored);
    if (intent.reload && ammo[slot] < weapon.magazine) return new Reloading();
    return this;
  }
}

export class Reloading extends HandsState {
  loaded = false;

  override ask(fighter: Fighter): HandsState {
    if (wantsThrow(fighter)) return new Throwing(fighter.intent.aim);
    return fighter.intent.swap ? new Swapping(fighter.held, fighter.stored) : this;
  }

  override advance(fighter: Fighter, seconds: number): HandsState {
    const { weapon, ammo, slot } = fighter;
    this.time += seconds;
    if (!this.loaded && this.time >= weapon.loadedAt) {
      this.loaded = true;
      ammo[slot] = weapon.magazine;
    }
    return this.time >= weapon.reload ? new Ready() : this;
  }

  override enter(fighter: Fighter): void {
    fighter.heard('reload');
  }

  override leave(fighter: Fighter): void {
    if (!this.loaded) fighter.heard('reloadCancel');
  }
}

export class Swapping extends HandsState {
  constructor(readonly from: WeaponName, readonly to: WeaponName) {
    super();
  }

  override get blocksShots(): boolean {
    return this.time < SWAP.ready;
  }

  override advance(fighter: Fighter, seconds: number): HandsState {
    const before = this.time;
    this.time += seconds;
    if (before < SWAP.change && this.time >= SWAP.change) fighter.changeWeapon();
    return this.time >= SWAP.duration ? new Ready() : this;
  }

  override enter(fighter: Fighter): void {
    fighter.heard('swap');
  }
}

export class Throwing extends HandsState {
  constructor(public aimed: boolean) {
    super();
  }

  override get blocksShots(): boolean {
    return true;
  }

  get waiting(): boolean {
    return this.time <= THROW.hold;
  }

  override advance(fighter: Fighter, seconds: number): HandsState {
    const { intent } = fighter;
    const { time: before, waiting } = this;
    if (waiting && intent.aim && !this.aimed) {
      fighter.lob = null;
      return new Ready();
    }
    this.aimed = intent.aim;
    this.time += seconds;
    if (waiting && this.time > THROW.hold && intent.grenade) this.time = THROW.hold;
    if (before < THROW.release && this.time >= THROW.release) fighter.release();
    return this.time >= THROW.duration ? new Ready() : this;
  }

  override enter(fighter: Fighter): void {
    fighter.heard('toss');
  }
}

export class Hands {
  state: HandsState = new Ready();
  // One press of the key throws once.
  pinReady = true;

  constructor(private readonly fighter: Fighter) {}

  go(next: HandsState): void {
    if (next === this.state) return;
    this.state.leave(this.fighter);
    this.state = next;
    if (next instanceof Throwing) this.pinReady = false;
    next.enter(this.fighter);
  }

  get throwing(): boolean {
    return this.state instanceof Throwing;
  }

  step(seconds: number): void {
    const { fighter } = this;
    if (!fighter.intent.grenade) this.pinReady = true;
    const { pinReady, throwing } = this;
    if (throwing) {
      this.go(this.state.advance(fighter, seconds));
      if (this.throwing) return;
      // The step that ends a throw does not start another one.
      this.pinReady = false;
    }
    this.go(this.state.ask(fighter));
    if (throwing) this.pinReady = pinReady;
    if (!this.throwing) this.go(this.state.advance(fighter, seconds));
  }

  // Stops without the sound of a cancelled reload.
  drop(): void {
    this.state = new Ready();
  }
}
