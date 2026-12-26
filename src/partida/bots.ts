import type { Side } from '../dodge';
import { still, type Fighter } from './combatiente';
import { BLAST, GRENADES, PATROL, SENSES, WEAPONS } from './datos';
import { solveLob, type Projectile } from './granadas';
import type { Match } from './partida';
import type { Path } from './rutas';
import type { Point } from './solidos';

type State = 'patrol' | 'search' | 'attack' | 'cover' | 'flee';

const LOOK_EVERY = 0.1;
const SEARCH_TIME = 8;
const COVER_TIME = 6;
const COVER_WAIT = 20;
const COVER_HEALTH = 40;
const QUIET = 30;
const SWAP_WAIT = 5;
const STUCK = 2;
const LOST = 10;
// More than one step of a stair: next to a staircase, it has not been climbed yet.
const LEVEL = 0.4;
const AVOID_REACH = 2.5;
const AVOID_WIDTH = { player: 1.2, bot: 0.95 };
const SNAGGED = 0.4;
// Seconds without advancing along the route before giving up shortcuts, and points it continues that way.
const STALLED = 1.5;
const CAREFUL = 8;
const FLEE_REACH = 7;
const LOB_EVERY = 0.6;
const LOB_WAIT = 11;
const LOB_NEAR = 7;
const LOB_FAR = 21;
const LOB_MISS = { pinata: 2.2, copal: 3, cempasuchil: 4 };
const HALF_SIGHT = (SENSES.angle / 2) * (Math.PI / 180);
const RADIANS = Math.PI / 180;

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

export class Brain {
  state: State = 'patrol';
  private target: Fighter | null = null;
  private seenFor = 0;
  private unseen = Infinity;
  private last: Point | null = null;
  private path: Path | null = null;
  private at = 0;
  private aimed = -1;
  private pending = false;
  private stateTime = 0;
  private covered = -Infinity;
  private clock = 0;
  private lookIn: number;
  private strafe: Side | 0 = 1;
  private strafeIn = 0;
  private burst = 0;
  private error = { yaw: 0, pitch: 0, goalYaw: 0, goalPitch: 0, change: 0 };
  private anchor: Point = [0, 0, 0];
  private around: { who: Fighter | null; side: number; time: number } = { who: null, side: 1, time: 0 };
  private anchorAge = 0;
  private frozen = 0;
  private stalled = 0;
  private careful = 0;
  private swapped = -Infinity;
  private dodgeIn = 0;
  private crouching = false;
  private lineClear = false;
  private fled = -1;
  private fear: { projectile: Projectile; since: number } | null = null;
  private lobIn = 2;
  private lobbed = -Infinity;
  private wander: Side = 1;
  private asking = false;

  constructor(
    private readonly self: Fighter,
    private readonly match: Match,
    private readonly index: number,
  ) {
    // Each bot looks in a different frame to spread the work.
    this.lookIn = (self.id / 8) * LOOK_EVERY;
  }

  reset(): void {
    this.enter('patrol');
    this.target = this.last = this.path = null;
    this.seenFor = 0;
    this.unseen = Infinity;
    this.covered = -Infinity;
    this.pending = false;
    this.anchorAge = this.frozen = 0;
    this.fear = null;
    this.lobIn = 1 + this.index * 0.4;
  }

  hear(source: Fighter): void {
    this.match.contact[this.self.team] = this.match.time;
    if (this.state === 'attack' || this.state === 'cover' || this.state === 'flee') return;
    this.last = [source.body.x, source.body.y, source.body.z];
    this.enter('search');
  }

  attacked(shooter: Fighter): void {
    const { self, match } = this;
    match.contact[self.team] = match.time;
    this.last = [shooter.body.x, shooter.body.y, shooter.body.z];
    if (this.state === 'patrol') this.enter('search');
    if (this.dodgeIn <= 0 && match.random() < 0.45) this.dodgeIn = 0.1 + match.random() * 0.2;
  }

  dazzled(): void {
    this.target = this.path = null;
    this.seenFor = 0;
    this.unseen = Infinity;
    this.wander = this.match.random() < 0.5 ? -1 : 1;
    this.match.release(this.self);
    this.enter(this.last ? 'search' : 'patrol');
  }

  think(seconds: number): void {
    const { self } = this;
    this.clock += seconds;
    this.stateTime += seconds;
    this.unseen += seconds;
    const intent = (self.intent = still());
    if (this.match.setup.grenade && this.endure(seconds)) return;
    if (this.match.setup.practice) {
      this.drill(seconds);
      return;
    }
    if ((this.lookIn -= seconds) <= 0) {
      this.lookIn += LOOK_EVERY;
      this.perceive();
    }
    if (this.state === 'attack') this.attack(seconds);
    else if (this.state === 'cover') this.cover();
    else if (this.state === 'search') this.search();
    else this.patrol();
    if (this.state !== 'attack') {
      this.match.release(self);
      if (self.ammo[self.slot] < self.weapon.magazine * 0.6 && this.unseen > 2) intent.reload = true;
    }
    if (this.dodgeIn > 0 && (this.dodgeIn -= seconds) <= 0) {
      const side: Side = this.match.random() < 0.5 ? -1 : 1;
      if (this.room(side, 3)) intent.dodge = side;
      this.dodgeIn = -1;
    }
    if (this.dodgeIn < 0) this.dodgeIn = Math.min(0, this.dodgeIn + seconds / 3);
    this.unstick(seconds);
  }

  private endure(seconds: number): boolean {
    const { self, match } = this;
    if (self.blastAge < BLAST.stun) return true;
    if (self.lob && !self.toss) {
      if (this.asking) {
        this.asking = false;
        self.intent.grenade = true;
        return true;
      }
      self.lob = null;
    }
    if (self.blind > 0) {
      if (self.blind > 0.6 && this.gap((-this.wander * Math.PI) / 2, 0.8)) self.intent.right = this.wander * 0.5;
      return true;
    }
    this.watchGround();
    if (this.state === 'flee') {
      const live = this.fear && match.projectiles.includes(this.fear.projectile);
      if (!live || this.stateTime > 4) {
        this.fear = null;
        this.enter(this.last ? 'search' : 'patrol');
        return false;
      }
      if (this.path) {
        this.follow(true);
        self.intent.sprint = Math.abs(self.intent.right) < 0.5;
      } else if (!this.pending) self.intent.crouch = true;
      return true;
    }
    if (self.toss) {
      const { lob } = self;
      if (lob) this.turn(lob.yaw, lob.pitch, seconds, 12);
      return true;
    }
    if (!match.setup.practice) this.considerLob(seconds);
    return Boolean(self.lob);
  }

  private watchGround(): void {
    const { self, match } = this;
    if (this.state === 'flee' || self.toss) return;
    const danger = match.projectiles.find(({ id, kind, owner, position }) => {
      if (kind !== 'pinata' || id === this.fled || (owner.team === self.team && owner !== self)) return false;
      const { x, y, z } = self.body;
      return Math.hypot(position[0] - x, position[2] - z) < FLEE_REACH && Math.abs(position[1] - y) < 3 && match.sees(position, self.eye);
    });
    if (!danger) {
      this.fear = null;
      return;
    }
    if (this.fear?.projectile !== danger) this.fear = { projectile: danger, since: this.clock };
    if (this.clock - this.fear.since < match.skill.reaction + 0.25) return;
    this.fled = danger.id;
    this.flee(danger);
  }

  private flee({ position }: Projectile): void {
    const { self, match } = this;
    const { routes, solids } = match;
    const { x, y, z } = self.body;
    const away = Math.atan2(z - position[2], x - position[0]);
    let best = -1;
    let most = -Infinity;
    for (let i = 0; i < 15; i++) {
      const turn = away + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 9;
      for (const reach of [3, 6]) {
        const node = routes.nearest(x + Math.cos(turn) * reach, y, z + Math.sin(turn) * reach, 1);
        if (node < 0 || Math.abs(routes.y[node] - y) > 1) continue;
        const place: Point = [routes.x[node], routes.y[node] + 1, routes.z[node]];
        const safe = !solids.clear([position[0], position[1] + 0.2, position[2]], place);
        const score = Math.min(8, Math.hypot(place[0] - position[0], place[2] - position[2])) + (safe ? 5 : 0) - Math.hypot(place[0] - x, place[2] - z) * 0.4;
        if (score <= most) continue;
        most = score;
        best = node;
      }
    }
    this.enter('flee');
    if (best >= 0) this.goNode(best);
  }

  private considerLob(seconds: number): void {
    const { self, match, target, last } = this;
    if ((this.lobIn -= seconds) > 0) return;
    this.lobIn = LOB_EVERY;
    const { grenade } = self;
    if (!grenade || !self.grenades || self.swap || !self.body.grounded || !last || !target?.alive) return;
    if (this.clock - this.lobbed < LOB_WAIT || self.coughing > 0) return;
    const away = Math.hypot(last[0] - self.body.x, last[2] - self.body.z);
    if (away < LOB_NEAR || away > LOB_FAR) return;
    const hidden = this.unseen > 0.5 && this.unseen < 5;
    const wants = {
      pinata: hidden ? 0.8 : away > 9 ? 0.12 : 0,
      copal: self.health < 60 ? 0.8 : self.reload !== null ? 0.4 : 0.05,
      cempasuchil: hidden ? 0.6 : 0.18,
    }[grenade];
    if (match.random() > wants) return;
    const share = grenade === 'copal' ? 0.6 : 1;
    this.lobAt([self.body.x + (last[0] - self.body.x) * share, last[1] + 0.1, self.body.z + (last[2] - self.body.z) * share]);
  }

  lobAt(target: Point): boolean {
    const { self, match } = this;
    const { grenade } = self;
    if (!grenade || self.toss || !self.alive) return false;
    const yaw = Math.atan2(-(target[0] - self.body.x), -(target[2] - self.body.z));
    const before = self.look.yaw;
    self.look.yaw = yaw;
    const from = self.hand;
    self.look.yaw = before;
    if (!match.solids.clear(self.eye, from)) return false;
    const { pitch, power, miss } = solveLob(from, target, GRENADES[grenade].fuse, match.solids);
    if (miss > LOB_MISS[grenade]) return false;
    self.lob = { yaw: Math.atan2(-(target[0] - from[0]), -(target[2] - from[2])), pitch, power };
    self.intent.grenade = this.asking = true;
    this.lobbed = this.clock;
    this.path = null;
    return true;
  }

  private drill(seconds: number): void {
    const { self, match } = this;
    const { player } = match;
    const [x, z] = match.home(self);
    const sees = player.alive && match.sees(self.eye, player.chest);
    if (sees) {
      this.last = [player.body.x, player.body.y, player.body.z];
      this.unseen = 0;
    }
    const strayed = Math.hypot(self.body.x - x, self.body.z - z);
    if (this.path) {
      this.follow(false);
      return;
    }
    if (strayed > 2.6 && !this.pending) {
      this.go([x, self.body.y, z]);
      return;
    }
    const sweep = sees ? 0 : Math.sin(this.clock * 1.3 + this.index) * 0.7;
    const facing = this.last ?? [x, 0, z + 10];
    this.turn(Math.atan2(-(facing[0] - self.body.x), -(facing[2] - self.body.z)) + sweep, 0, seconds, sees ? 7 : 3);
    self.intent.aim = sees && this.index % 2 === 0;
    if (this.index % 2 === 0) return;
    if ((this.strafeIn -= seconds) <= 0) {
      this.strafeIn = 1.2 + match.random();
      this.strafe = this.strafe === 1 ? -1 : 1;
    }
    if (this.strafe && this.room(this.strafe, 1)) self.intent.right = this.strafe;
  }

  private enter(state: State): void {
    if (state !== this.state) this.stateTime = 0;
    this.state = state;
    this.path = null;
    this.crouching = false;
  }

  private perceive(): void {
    const { self, match } = this;
    let best: Fighter | null = null;
    let least = Infinity;
    const eye = self.eye;
    for (const other of match.fighters) {
      if (other.team === self.team || !other.alive) continue;
      const dx = other.body.x - eye[0];
      const dz = other.body.z - eye[2];
      const distance = Math.hypot(dx, other.body.y - self.body.y, dz);
      if (distance > SENSES.sight) continue;
      const known = other === this.target && this.unseen < 1;
      if (!known && distance > 1.5 && Math.abs(wrap(Math.atan2(-dx, -dz) - self.look.yaw)) > HALF_SIGHT) continue;
      if (!match.sees(eye, other.head) && !match.sees(eye, other.chest)) continue;
      const score = distance * (other === this.target ? 0.7 : 1);
      if (score < least) {
        least = score;
        best = other;
      }
    }
    if (!best) {
      if (this.unseen > 0.4) this.seenFor = 0;
      return;
    }
    if (best !== this.target) {
      this.match.release(self);
      this.target = best;
      this.seenFor = 0;
    }
    this.seenFor += LOOK_EVERY;
    this.unseen = 0;
    this.last = [best.body.x, best.body.y, best.body.z];
    match.contact[self.team] = match.time;
    if (this.state === 'patrol' || this.state === 'search') this.enter('attack');
  }

  private patrol(): void {
    const { self, match } = this;
    const quiet = match.time - match.contact[self.team] > QUIET;
    if (!this.path && !this.pending) this.go(quiet ? this.nearRival() : this.zone());
    this.follow(quiet);
  }

  private zone(): Point {
    const { match, index } = this;
    // Each bot on the team takes a different group of zones.
    const choices = PATROL.filter((_, i) => i % 4 === index % 4);
    return choices[Math.floor(match.random() * choices.length)];
  }

  private nearRival(): Point {
    const { self, match } = this;
    const rivals = match.fighters.filter((other) => other.team !== self.team && other.alive);
    if (!rivals.length) return this.zone();
    const { body } = rivals.reduce((a, b) => (this.distance(b) < this.distance(a) ? b : a));
    const spread = () => (match.random() - 0.5) * 12;
    return [body.x + spread(), body.y, body.z + spread()];
  }

  private search(): void {
    if (!this.last || this.stateTime > SEARCH_TIME) {
      this.enter('patrol');
      return;
    }
    if (!this.path && !this.pending) {
      const { body } = this.self;
      if (Math.hypot(body.x - this.last[0], body.z - this.last[2]) < 2.5) {
        const { random } = this.match;
        this.last = [this.last[0] + (random() - 0.5) * 14, this.last[1], this.last[2] + (random() - 0.5) * 14];
      }
      this.go(this.last);
    }
    this.follow(false);
  }

  private attack(seconds: number): void {
    const { self, match, target } = this;
    if (!target?.alive || this.unseen > 1.2) {
      this.enter(target?.alive ? 'search' : 'patrol');
      return;
    }
    const distance = this.distance(target);
    const empty = self.ammo[self.slot] === 0;
    if ((self.health < COVER_HEALTH || empty) && this.clock - this.covered > COVER_WAIT && this.findCover(target)) return;

    this.chooseWeapon(distance);
    const { weapon } = self;
    this.aimAt(target, seconds, distance);
    if (empty) self.intent.reload = true;

    const [best, longest] = weapon.range;
    const far = distance > longest * 0.85;
    const chasing = far || (distance > best * 1.6 && self.held === 'jaguar');
    const blind = this.unseen > 0.3;
    if ((chasing || blind) && this.last) {
      if (!this.path && !this.pending) this.go(this.last);
      this.follow(false);
    } else {
      this.path = null;
      this.sidestep(seconds, distance, best);
    }

    const ready = this.seenFor >= match.skill.reaction && !blind && distance < longest;
    if (!ready || !match.mayAttack(self, target)) return;
    self.intent.aim = distance > 5;
    if (weapon.automatic) {
      this.burst -= seconds;
      if (this.burst < -0.35 - distance * 0.008) this.burst = 0.45 + match.random() * 0.5;
      if (this.burst < 0) return;
    }
    if (self.aim < 0.9 && self.intent.aim) return;
    if (this.onTarget(target, distance)) self.intent.fire = weapon.automatic || self.shotAge > weapon.wait + 0.08;
  }

  private chooseWeapon(distance: number): void {
    const { self, match } = this;
    if (self.swap || match.time - this.swapped < SWAP_WAIT) return;
    // It prefers its main weapon, even if it is not the best one for that distance.
    const fit = (name: Fighter['held']) => {
      const [best, longest] = WEAPONS[name].range;
      const loyalty = name === self.weapons[0] ? -0.6 : 0;
      if (distance > longest) return loyalty + 0.6 + (distance - longest) / 10;
      return loyalty + Math.abs(distance - best) / best + (name === 'garza' && distance < 15 ? 3 : 0);
    };
    if (fit(self.stored) + 0.4 < fit(self.held)) {
      self.intent.swap = true;
      this.swapped = match.time;
    }
  }

  private aimAt(target: Fighter, seconds: number, distance: number): void {
    const { self, match, error } = this;
    const { reaction } = match.skill;
    // It sees where the target was a moment ago and assumes it kept going the same way.
    const before = target.past(reaction + 0.1);
    const then = target.past(reaction);
    const guess = (i: 0 | 2) => then[i] + ((then[i] - before[i]) / 0.1) * reaction;
    const chest = target.chest;
    const eye = self.eye;
    const dx = guess(0) + (chest[0] - target.body.x) - eye[0];
    const dy = then[1] + (chest[1] - target.body.y) - eye[1];
    const dz = guess(2) + (chest[2] - target.body.z) - eye[2];

    if ((error.change -= seconds) <= 0) {
      error.change = 0.25 + match.random() * 0.35;
      const steady = Math.max(0.35, 1 - (this.seenFor - reaction) * 0.18);
      const size = match.skill.error * RADIANS * steady * Math.sqrt(match.random());
      const turn = match.random() * Math.PI * 2;
      error.goalYaw = Math.cos(turn) * size;
      error.goalPitch = Math.sin(turn) * size * 0.6;
    }
    const drift = 1 - Math.exp(-6 * seconds);
    error.yaw += (error.goalYaw - error.yaw) * drift;
    error.pitch += (error.goalPitch - error.pitch) * drift;

    const yaw = Math.atan2(-dx, -dz) + error.yaw;
    const pitch = Math.atan2(dy, Math.hypot(dx, dz)) + error.pitch;
    this.turn(yaw, pitch, seconds, distance < 6 ? 8 : 11);
  }

  private onTarget(target: Fighter, distance: number): boolean {
    const { self, match } = this;
    const eye = self.eye;
    const chest = target.chest;
    const yaw = Math.atan2(-(chest[0] - eye[0]), -(chest[2] - eye[2]));
    const loose = match.skill.error * RADIANS + 0.5 / distance;
    if (Math.abs(wrap(yaw - self.look.yaw)) > loose) return false;
    // It does not shoot if a teammate is in the way.
    if (this.clock * 60 % 6 < 1) this.lineClear = match.trace(self, eye, self.direction, distance).fighter?.team !== self.team;
    return this.lineClear;
  }

  private sidestep(seconds: number, distance: number, best: number): void {
    const { self, match } = this;
    if ((this.strafeIn -= seconds) <= 0) {
      this.strafeIn = 0.6 + match.random() * 0.9;
      const roll = match.random();
      const pause = self.held === 'garza' ? 0.45 : 0.15;
      this.strafe = roll < pause ? 0 : roll < (1 + pause) / 2 ? -1 : 1;
      this.crouching = this.strafe === 0 && distance > 15 && match.random() < 0.6;
    }
    if (this.strafe && !this.room(this.strafe, 1)) this.strafe = this.room(-this.strafe as Side, 1) ? (-this.strafe as Side) : 0;
    self.intent.right = this.strafe;
    if (distance < best * 0.5 && self.held !== 'jaguar') self.intent.forward = this.gap(Math.PI, 1) ? -1 : 0;
    self.intent.crouch = this.crouching;
  }

  private room(side: Side, reach: number): boolean {
    return this.gap((-side * Math.PI) / 2, reach);
  }

  private gap(turn: number, reach: number): boolean {
    const { self, match } = this;
    const { x, y, z } = self.body;
    const yaw = self.look.yaw + turn;
    const node = match.routes.nearest(x - Math.sin(yaw) * reach, y, z - Math.cos(yaw) * reach, 0.5);
    const from = match.routes.nearest(x, y, z, 1);
    return node >= 0 && from >= 0 && Math.abs(match.routes.y[node] - y) < 0.3 && match.routes.straight(from, node);
  }

  private findCover(target: Fighter): boolean {
    const { self, match } = this;
    const { routes, solids, random } = match;
    const danger = target.eye;
    let best = -1;
    let least = Infinity;
    for (let i = 0; i < 28; i++) {
      const turn = random() * Math.PI * 2;
      const reach = 2 + random() * 11;
      const node = routes.nearest(self.body.x + Math.cos(turn) * reach, self.body.y, self.body.z + Math.sin(turn) * reach, 1);
      if (node < 0 || Math.abs(routes.y[node] - self.body.y) > 1.5) continue;
      const point: Point = [routes.x[node], routes.y[node] + 1.45, routes.z[node]];
      const cost = Math.hypot(point[0] - self.body.x, point[2] - self.body.z);
      if (cost >= least || solids.clear(danger, point)) continue;
      least = cost;
      best = node;
    }
    if (best < 0) return false;
    this.covered = this.clock;
    this.enter('cover');
    this.goNode(best);
    return true;
  }

  private cover(): void {
    const { self } = this;
    const arrived = !this.path && !this.pending;
    if (arrived || this.unseen > 0.3) self.intent.reload = true;
    const full = self.ammo[self.slot] === self.weapon.magazine;
    if ((arrived && full && self.reload === null) || this.stateTime > COVER_TIME) {
      this.enter(this.unseen < 0.5 ? 'attack' : 'search');
      return;
    }
    self.intent.crouch = arrived;
    this.follow(self.reload === null);
  }

  private distance({ body }: Fighter): number {
    const { x, y, z } = this.self.body;
    return Math.hypot(body.x - x, body.y - y, body.z - z);
  }

  private go([x, y, z]: Point): void {
    this.goNode(this.match.routes.nearest(x, y, z, 6));
  }

  private goNode(goal: number): void {
    const { self, match } = this;
    const { x, y, z } = self.body;
    this.pending = true;
    match.paths.request(self, match.routes.nearest(x, y, z), goal, (path) => {
      this.pending = false;
      this.path = path && path.nodes.length > 1 ? path : null;
      this.stalled = this.careful = this.at = 0;
      this.aimed = -1;
    });
  }

  // Follows the route and cuts the corner when it can go in a straight line.
  private follow(sprint: boolean): void {
    const { self, match, path } = this;
    if (!path) return;
    const { routes } = match;
    const { nodes } = path;
    const { x, y, z } = self.body;
    const close = (i: number, reach: number) =>
      Math.hypot(routes.x[nodes[i]] - x, routes.z[nodes[i]] - z) < reach && Math.abs(routes.y[nodes[i]] - y) < LEVEL;
    // If something stops it or it goes back and forth between two shortcuts, it drops them and goes point by point.
    this.stalled += 1 / 60;
    if (this.stalled > STALLED && !this.careful) this.careful = CAREFUL;
    const before = this.at;
    const snagged = this.frozen > SNAGGED || this.careful > 0;
    while (this.at < nodes.length - 1 && (close(this.at, snagged ? 0.12 : 0.45) || (close(this.at, 2) && this.taken(nodes[this.at])))) this.at++;
    if (this.at === nodes.length - 1 && (close(this.at, 0.5) || (close(this.at, 2) && this.taken(nodes[this.at])))) {
      this.path = null;
      return;
    }
    if (this.aimed < this.at || this.clock * 60 % 10 < 1) {
      const from = routes.nearest(x, y, z, 1);
      this.aimed = this.at;
      for (const skip of snagged ? [] : [20, 12, 7, 4, 2]) {
        const i = Math.min(nodes.length - 1, this.at + skip);
        if (from < 0 || !routes.straight(from, nodes[i])) continue;
        this.aimed = i;
        break;
      }
    }
    const goal = nodes[this.aimed];
    if (this.aimed > this.at && close(this.aimed, 0.6)) this.at = this.aimed;
    if (this.at > before) {
      this.stalled = 0;
      this.careful = Math.max(0, this.careful - (this.at - before));
    }
    const yaw = Math.atan2(-(routes.x[goal] - x), -(routes.z[goal] - z));
    if (this.state !== 'attack') this.turn(yaw, 0, 1 / 60, 9);
    const off = wrap(yaw + this.avoid(yaw) - self.look.yaw);
    self.intent.forward = Math.cos(off);
    self.intent.right = -Math.sin(off);
    self.intent.sprint = sprint && Math.abs(off) < 0.5 && nodes.length - this.at > 12;
    if (self.sprinting && this.clock % 0.5 < 1 / 60) match.noise(self, SENSES.sprint);
  }

  private berth(other: Fighter): number {
    return other === this.match.player && !this.match.brains.has(other) ? AVOID_WIDTH.player : AVOID_WIDTH.bot;
  }

  // Someone is standing on that point of the route.
  private taken(node: number): boolean {
    const { self, match } = this;
    const { x, y, z } = match.routes;
    return match.fighters.some(
      (other) =>
        other !== self && other.alive && Math.abs(other.body.y - y[node]) < 1.2 &&
        Math.hypot(other.body.x - x[node], other.body.z - z[node]) < this.berth(other) + 0.1,
    );
  }

  // Goes around whoever is in front. It leaves the player more space, so it does not block their view.
  private avoid(yaw: number): number {
    const { self, match } = this;
    let nearest = AVOID_REACH;
    let bearing = 0;
    let berth = 0;
    let who: Fighter | null = null;
    for (const other of match.fighters) {
      if (other === self || !other.alive || Math.abs(other.body.y - self.body.y) > 1.2) continue;
      const dx = other.body.x - self.body.x;
      const dz = other.body.z - self.body.z;
      const distance = Math.hypot(dx, dz);
      if (distance >= nearest) continue;
      const angle = wrap(Math.atan2(-dx, -dz) - yaw);
      const needed = Math.asin(Math.min(1, this.berth(other) / distance));
      if (Math.abs(angle) >= needed) continue;
      [nearest, bearing, berth, who] = [distance, angle, needed, other];
    }
    if (!who) return 0;
    // It keeps the side it chose, so it does not hesitate in front of the same person.
    if (this.around.who !== who || this.clock - this.around.time > 0.5) this.around = { who, side: bearing > 0 ? -1 : 1, time: 0 };
    this.around.time = this.clock;
    // If it makes no progress on that side, it tries the other.
    if (this.frozen > 0.4 && this.frozen % 0.4 < 1 / 60) this.around.side *= -1;
    const heading = yaw - self.look.yaw;
    for (const side of [this.around.side, -this.around.side]) {
      const turn = bearing + side * berth;
      if (!this.gap(heading + turn, 0.8)) continue;
      this.around.side = side;
      return turn;
    }
    return 0;
  }

  private turn(yaw: number, pitch: number, seconds: number, speed: number): void {
    const { look } = this.self;
    const share = 1 - Math.exp(-speed * seconds);
    look.yaw += wrap(yaw - look.yaw) * share;
    look.pitch += (Math.max(-1.3, Math.min(1.3, pitch)) - look.pitch) * share;
  }

  private unstick(seconds: number): void {
    const { self } = this;
    const { x, y, z } = self.body;
    const travelling = this.path !== null && (self.intent.forward !== 0 || self.intent.right !== 0);
    if (!travelling || Math.hypot(x - this.anchor[0], z - this.anchor[2]) > 0.6) {
      this.anchor = [x, y, z];
      this.anchorAge = 0;
      if (travelling) this.frozen = 0;
      return;
    }
    this.anchorAge += seconds;
    this.frozen += seconds;
    if (this.frozen > LOST) {
      this.frozen = 0;
      this.relocate();
    } else if (this.anchorAge > STUCK) {
      this.anchorAge = 0;
      this.path = null;
      if (this.state === 'cover') this.enter('search');
      else if (this.state !== 'attack') this.enter('patrol');
    }
  }

  // Last resort: the nearest free point that nobody is looking at.
  private relocate(): void {
    const { self, match } = this;
    const { routes, solids, random } = match;
    for (let reach = 2; reach < 30; reach += 1) {
      const turn = random() * Math.PI * 2;
      const node = routes.nearest(self.body.x + Math.cos(turn) * reach, self.body.y, self.body.z + Math.sin(turn) * reach, 1.5);
      if (node < 0 || !routes.open(node)) continue;
      const point: Point = [routes.x[node], routes.y[node] + 1.2, routes.z[node]];
      const watched = match.fighters.some((other) => other !== self && other.alive && solids.clear(other.eye, point));
      if (watched) continue;
      self.place(routes.x[node], routes.y[node], routes.z[node], self.look.yaw);
      break;
    }
    this.enter('patrol');
  }
}

