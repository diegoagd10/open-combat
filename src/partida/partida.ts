import type { Surface } from '../geometry';
import { PLAYER_HEIGHT, move } from '../physics';
import { Brain } from './bots';
import { Fighter, type FighterEvent } from './combatiente';
import {
  BASES, BLAST, HITBOX, LOADOUTS, PINATA, RETURNS, RETURN_DISTANCE, RULES, SENSES, SKILLS, STANDARD, STARTS, TEAMS,
  type CharacterName, type Difficulty, type ModeName, type Size, type TeamName, type WeaponName,
} from './datos';
import { blastDamage, exposed, fly, reachTo, toss, type Projectile } from './granadas';
import { FlagObjective, type News, type Objective } from './modos';
import { HotspotObjective } from './punto';
import { PathFinder, type Routes } from './rutas';
import type { Point, Solids } from './solidos';

export const TICK = 1 / 60;
const PATH_WORK = 4000;
const RADIANS = Math.PI / 180;
const PERSONAL_SPACE = 0.8;
const REACH = 250;

export interface Impact {
  point: Point;
  normal: Point;
  surface: Surface | 'body' | null;
}

export type MatchEvent =
  | { type: 'start' }
  | { type: 'shot'; shooter: Fighter; weapon: WeaponName; muzzle: Point; impacts: Impact[] }
  | { type: 'hurt'; victim: Fighter; shooter: Fighter; damage: number; angle: number; head: boolean; down: boolean }
  | { type: 'down'; victim: Fighter; shooter: Fighter; weapon: WeaponName | 'pinata'; head: boolean }
  | { type: 'throw'; projectile: Projectile }
  | { type: 'bounce'; projectile: Projectile; speed: number }
  | { type: 'beep'; projectile: Projectile; left: number }
  | { type: 'burst'; projectile: Projectile }
  | { type: 'respawn'; fighter: Fighter }
  | { type: 'lastStand'; fighter: Fighter }
  | { type: 'reveal'; fighter: Fighter }
  | { type: 'news'; news: News; team: TeamName | null; fighter: Fighter | null }
  | { type: 'over'; winner: TeamName | null }
  | { type: FighterEvent; fighter: Fighter };

export interface Setup {
  team: TeamName;
  character?: CharacterName;
  weapons: readonly [WeaponName, WeaponName];
  difficulty: Difficulty;
  mode?: ModeName;
  size?: Size;
  lives?: number;
  south: boolean;
  human: boolean;
  random: () => number;
  // Where `random` comes from, to play the same match again.
  seed?: number;
}

export type Phase = 'countdown' | 'playing' | 'over';

export const rival = (team: TeamName): TeamName => (team === 'red' ? 'serpiente' : 'red');

export interface Drawn {
  step: number;
  share: number;
}

export class Match {
  readonly fighters: Fighter[] = [];
  readonly player: Fighter;
  readonly paths: PathFinder;
  readonly random: () => number;
  readonly skill;
  readonly size: Size;
  readonly lives: number;
  readonly objective: Objective | null;
  // Last moment when each team saw or heard a rival.
  readonly contact: Record<TeamName, number> = { red: 0, serpiente: 0 };
  events: MatchEvent[] = [];
  phase: Phase = 'countdown';
  time = -RULES.countdown;
  winner: TeamName | null = null;
  // Where the player aims from. `drawn` says what was on the screen: the last step and how much of it was drawn.
  aimFrom: { origin: Point; direction: Point; drawn?: Drawn } | null = null;
  steps = 0;
  readonly projectiles: Projectile[] = [];
  private launched = 0;
  readonly brains = new Map<Fighter, Brain>();
  private readonly attackers = new Set<Fighter>();
  private readonly noticed: Record<TeamName, number> = { red: -Infinity, serpiente: -Infinity };

  constructor(
    readonly solids: Solids,
    readonly routes: Routes,
    readonly setup: Setup,
  ) {
    this.random = setup.random;
    this.skill = SKILLS[setup.difficulty];
    this.size = setup.size ?? STANDARD.size;
    const mode = setup.mode ?? 'combate';
    this.lives = mode === 'combate' ? (setup.lives ?? STANDARD.lives) : Infinity;
    this.paths = new PathFinder(routes);
    const own = setup.south ? 1 : 0;
    for (const team of [setup.team, rival(setup.team)]) {
      const side = team === setup.team ? own : 1 - own;
      const { characters, names } = TEAMS[team];
      const lead = team === setup.team && setup.character ? characters.indexOf(setup.character) : Math.floor(this.random() * characters.length);
      for (let i = 0; i < this.size; i++) {
        const mine = team === setup.team && i === 0;
        const name = mine && setup.human ? 'You' : names[i];
        const fighter = new Fighter(this.fighters.length, team, name, mine ? setup.weapons : LOADOUTS[i % LOADOUTS.length], this.lives, characters[(lead + i) % characters.length]);
        fighter.human = mine && setup.human;
        const [x, z] = STARTS[side][i];
        fighter.place(x, this.floor(x, z), z, side ? 0 : Math.PI);
        fighter.heard = (type) => this.events.push({ type, fighter });
        this.fighters.push(fighter);
        if (!mine || !setup.human) this.brains.set(fighter, new Brain(fighter, this, i));
      }
    }
    this.player = this.fighters[0];
    const base = (side: number): Point => {
      const [x, z] = BASES[side];
      return [x, this.floor(x, z), z];
    };
    const homes = { [setup.team]: base(own), [rival(setup.team)]: base(1 - own) } as Record<TeamName, Point>;
    this.objective = mode === 'bandera' ? new FlagObjective(this, homes) : mode === 'punto' ? new HotspotObjective(this, homes) : null;
  }

  get respawnWait(): number {
    return this.objective?.respawnWait ?? RULES.respawnWait;
  }

  tell(news: News, team: TeamName | null, fighter: Fighter | null): void {
    this.events.push({ type: 'news', news, team, fighter });
  }

  floor(x: number, z: number): number {
    const node = this.routes.nearest(x, 0.15, z);
    return node < 0 ? 0.15 : this.routes.y[node];
  }

  team(name: TeamName): Fighter[] {
    return this.fighters.filter(({ team }) => team === name);
  }

  step(): void {
    if (this.phase !== 'over') this.time += TICK;
    if (this.phase === 'countdown') {
      if (this.time < 0) return;
      this.phase = 'playing';
      this.time = 0;
      this.events.push({ type: 'start' });
    }
    const playing = this.phase === 'playing';
    this.paths.work(PATH_WORK);
    for (const fighter of this.fighters) {
      if (playing && fighter.alive) this.brains.get(fighter)?.think(TICK);
      else if (!playing) fighter.intent = { ...fighter.intent, forward: 0, right: 0, fire: false, jump: false, dodge: 0, sprint: false, aim: false, grenade: false };
    }
    const fired: Fighter[] = [];
    for (const fighter of this.fighters) {
      const { x, z } = fighter.body;
      if (fighter.step(TICK, this.solids.near(x, z, 2.5))) fired.push(fighter);
      if (fighter.body.y < -20) this.rescue(fighter);
    }
    this.separate();
    // All the shots of this step are fired before counting who went down. That is how a draw is possible.
    const standing = new Set(this.fighters.filter(({ alive }) => alive));
    for (const fighter of fired) this.shoot(fighter, standing);
    this.lobs(playing);
    this.steps++;
    for (const fighter of this.fighters) fighter.remember();
    if (playing) this.referee();
  }

  private lobs(playing: boolean): void {
    for (const fighter of this.fighters) {
      if (!fighter.thrown) continue;
      fighter.thrown = false;
      this.launch(fighter);
    }
    const burst: Projectile[] = [];
    for (const projectile of this.projectiles) {
      projectile.age += TICK;
      const bounce = fly(projectile, TICK, this.solids);
      if (bounce && bounce.speed > 0) this.events.push({ type: 'bounce', projectile, speed: bounce.speed });
      const left = PINATA.fuse - projectile.age;
      projectile.beep -= TICK;
      if (projectile.beep <= 0 && left > 0) {
        projectile.beep = Math.max(0.09, Math.min(0.5, left * 0.22));
        this.events.push({ type: 'beep', projectile, left });
      }
      if (left <= 0 || projectile.position[1] < -20) burst.push(projectile);
    }
    if (!burst.length) return;
    this.projectiles.splice(0, Infinity, ...this.projectiles.filter((projectile) => !burst.includes(projectile)));
    for (const projectile of burst) this.burst(projectile, playing);
  }

  private launch(fighter: Fighter): void {
    const { eye, hand, lob, look } = fighter;
    const from = this.solids.clear(eye, hand) ? hand : eye;
    const flight = toss(from, lob?.yaw ?? look.yaw, lob?.pitch ?? look.pitch, lob?.power);
    fighter.lob = null;
    const projectile: Projectile = { ...flight, id: this.launched++, owner: fighter, age: 0, beep: 0 };
    this.projectiles.push(projectile);
    this.events.push({ type: 'throw', projectile });
  }

  private burst(projectile: Projectile, playing: boolean): void {
    const { owner, position } = projectile;
    this.events.push({ type: 'burst', projectile });
    if (!playing) return;
    const near = this.fighters.filter((fighter) => fighter.alive && fighter.protection <= 0 && (fighter === owner || fighter.team !== owner.team));
    this.noise(owner.team, position, BLAST.heard);
    for (const victim of near) {
      const distance = reachTo(position, victim);
      const damage = blastDamage(distance);
      if (!damage || !exposed(position, victim, this.solids)) continue;
      const { x, z } = victim.body;
      const angle = Math.atan2(-(position[0] - x), -(position[2] - z));
      const down = victim.blast(damage, angle, BLAST.push * (1 - (0.6 * distance) / BLAST.reach));
      this.wounded(victim, owner, position, damage, angle, false, down, 'pinata');
    }
  }

  private wounded(victim: Fighter, shooter: Fighter, source: Point, damage: number, angle: number, head: boolean, down: boolean, weapon: WeaponName | 'pinata'): void {
    this.events.push({ type: 'hurt', victim, shooter, damage, angle, head, down });
    if (shooter !== victim) this.brains.get(victim)?.attacked(source);
    if (!down) return;
    if (shooter !== victim) shooter.downs++;
    this.release(victim);
    this.events.push({ type: 'down', victim, shooter, weapon, head });
  }

  private rescue(fighter: Fighter): void {
    const [x, y, z] = this.returnPoint(fighter);
    fighter.place(x, y, z, fighter.look.yaw);
  }

  // Nobody passes through anybody. Between a bot and the player, the bot moves aside unless a wall prevents it.
  private separate(): void {
    const { fighters } = this;
    for (let i = 0; i < fighters.length; i++) {
      for (let j = i + 1; j < fighters.length; j++) {
        const [a, b] = [fighters[i], fighters[j]];
        if (!a.alive || !b.alive || Math.abs(a.body.y - b.body.y) > 1.2) continue;
        if (this.brains.has(a)) {
          this.nudge(a, b, 0.5);
          this.nudge(b, a, 1);
        } else this.nudge(b, a, 1);
        this.nudge(a, b, 1);
      }
    }
  }

  // Moves `fighter` away from `other` by the given share of their overlap.
  private nudge(fighter: Fighter, other: Fighter, share: number): void {
    const { body } = fighter;
    const dx = body.x - other.body.x;
    const dz = body.z - other.body.z;
    const distance = Math.hypot(dx, dz);
    if (distance >= PERSONAL_SPACE || !body.grounded) return;
    const push = ((PERSONAL_SPACE - distance) * share) / TICK;
    const [x, z] = distance > 0.01 ? [(dx / distance) * push, (dz / distance) * push] : [push, 0];
    move(body, x, z, TICK, this.solids.near(body.x, body.z, 2.5));
  }

  private view(shooter: Fighter): { origin: Point; direction: Point; drawn?: Drawn } {
    return shooter === this.player && this.aimFrom ? this.aimFrom : { origin: shooter.eye, direction: shooter.direction };
  }

  // What is under the crosshair.
  private pointed(shooter: Fighter, from: Point, direction: Point, standing?: Set<Fighter>, drawn?: Drawn): Point {
    // The camera is behind: whatever is between it and the character does not count.
    const skip = Math.max(0, along(from, shooter.eye, direction)) + 0.3;
    return this.trace(shooter, ahead(from, direction, skip), direction, REACH, standing, drawn).point;
  }

  // Where the shot leaves from. If something covers the barrel, it leaves from another part of the body with a clear line
  // to the crosshair: the eyes, or the side of the head or the shoulder closest to the camera. All of them are inside the
  // hit zones, so whoever shoots over cover can also be hit over it.
  origin(shooter: Fighter): Point {
    const { eye, chest, muzzle, head, neck } = shooter;
    const view = this.view(shooter);
    const target = this.pointed(shooter, view.origin, view.direction, undefined, view.drawn);
    const { yaw } = shooter.look;
    const right: Point = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const side = Math.sign(along(eye, view.origin, right)) || 1;
    const beside = ([x, y, z]: Point, reach: number): Point => [x + right[0] * side * reach, y, z + right[2] * side * reach];
    const free = this.solids.clear(chest, muzzle) || this.solids.clear(eye, muzzle);
    const shoulder: Point = [neck[0], neck[1] - HITBOX.body * 0.6, neck[2]];
    const places = [...(free ? [muzzle] : []), eye, beside(head, HITBOX.head), beside(shoulder, HITBOX.body)];
    const clear = places.find((place, i) => ((i === 0 && free) || this.solids.clear(eye, place)) && this.arrives(place, target));
    // Without a clear line, the shot hits the cover. With the barrel on the other side of a wall, it leaves from the chest.
    return clear ?? (free ? muzzle : chest);
  }

  private arrives(from: Point, to: Point): boolean {
    const reach = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const way: Point = [(to[0] - from[0]) / reach, (to[1] - from[1]) / reach, (to[2] - from[2]) / reach];
    return this.solids.ray(...from, ...way, reach, true).distance > reach - 0.3;
  }

  private shoot(shooter: Fighter, standing: Set<Fighter>): void {
    const { weapon, held } = shooter;
    const view = this.view(shooter);
    const muzzle = this.origin(shooter);
    const impacts: Impact[] = [];
    const damage = new Map<Fighter, { total: number; head: boolean }>();
    for (let i = 0; i < weapon.pellets; i++) {
      const target = this.pointed(shooter, view.origin, this.scatter(view.direction, shooter.spread), standing, view.drawn);
      const reach = Math.hypot(target[0] - muzzle[0], target[1] - muzzle[1], target[2] - muzzle[2]);
      const straight: Point = [(target[0] - muzzle[0]) / reach, (target[1] - muzzle[1]) / reach, (target[2] - muzzle[2]) / reach];
      const hit = this.trace(shooter, muzzle, straight, reach + 0.1, standing, view.drawn);
      impacts.push({ point: hit.point, normal: hit.normal, surface: hit.fighter ? 'body' : hit.surface });
      if (!hit.fighter || hit.fighter.team === shooter.team || hit.fighter.protection > 0) continue;
      const { body } = shooter;
      const distance = Math.hypot(hit.point[0] - body.x, hit.point[1] - body.y, hit.point[2] - body.z);
      const sum = damage.get(hit.fighter) ?? { total: 0, head: false };
      sum.total += falloff(hit.head ? weapon.head : weapon.body, distance);
      sum.head ||= hit.head;
      damage.set(hit.fighter, sum);
    }
    shooter.recoil(this.random);
    this.events.push({ type: 'shot', shooter, weapon: held, muzzle, impacts });
    this.noise(shooter.team, shooter.spot, SENSES.shots);
    for (const [victim, { total, head }] of damage) {
      if (!victim.alive) continue;
      const angle = Math.atan2(-(shooter.body.x - victim.body.x), -(shooter.body.z - victim.body.z));
      const down = victim.hurt(total, angle);
      this.wounded(victim, shooter, shooter.spot, total, angle, head, down, held);
    }
  }

  // First hit of a shot against the map or a fighter. The player shoots at what the last frame showed, so with `drawn` the
  // fighters are where they were drawn.
  trace(shooter: Fighter, origin: Point, direction: Point, limit: number, standing?: Set<Fighter>, drawn?: Drawn) {
    const wall = this.solids.ray(...origin, ...direction, limit, true);
    let distance = wall.distance;
    let found: Fighter | null = null;
    let head = false;
    for (const fighter of this.fighters) {
      if (fighter === shooter || !(standing ? standing.has(fighter) : fighter.alive)) continue;
      const { spot: [x, y, z], head: top, neck } = drawn ? fighter.zonesAgo(this.steps - drawn.step, drawn.share) : fighter.zones;
      if (alongLine(origin, direction, [x, y + 1, z]) > 1.6) continue;
      const crown = sphere(origin, direction, top, HITBOX.head);
      if (crown < distance) {
        distance = crown;
        found = fighter;
        head = true;
      }
      const torso = capsule(origin, direction, [x, y + HITBOX.body, z], [neck[0], neck[1] - HITBOX.body * 0.6, neck[2]], HITBOX.body);
      if (torso < distance) {
        distance = torso;
        found = fighter;
        head = false;
      }
    }
    const point = ahead(origin, direction, distance);
    const normal: Point = found ? [-direction[0], -direction[1], -direction[2]] : wall.normal;
    return { point, normal, distance, fighter: found, head, surface: found || !wall.box ? null : (wall.box.surface ?? 'stone') };
  }

  private scatter([x, y, z]: Point, degrees: number): Point {
    if (!degrees) return [x, y, z];
    const radius = Math.tan((degrees / 2) * RADIANS) * Math.sqrt(this.random());
    const turn = this.random() * Math.PI * 2;
    const flat = Math.hypot(x, z) || 1;
    const [rx, rz] = [-z / flat, x / flat];
    const up: Point = [-rz * y, rz * x - rx * z, rx * y];
    const a = Math.cos(turn) * radius;
    const b = Math.sin(turn) * radius;
    const out: Point = [x + rx * a + up[0] * b, y + up[1] * b, z + rz * a + up[2] * b];
    const length = Math.hypot(...out);
    return [out[0] / length, out[1] / length, out[2] / length];
  }

  noise(team: TeamName, source: Point, reach: number): void {
    const [x, y, z] = source;
    for (const [fighter, brain] of this.brains) {
      if (fighter.team === team || !fighter.alive) continue;
      if (Math.hypot(x - fighter.body.x, y - fighter.body.y, z - fighter.body.z) < reach) brain.hear(source);
    }
  }

  // The difficulty limits how many bots shoot at you at once.
  mayAttack(bot: Fighter, target: Fighter): boolean {
    if (!this.setup.human || target !== this.player || this.attackers.has(bot)) return true;
    if (this.attackers.size >= this.skill.attackers) return false;
    this.attackers.add(bot);
    return true;
  }

  release(bot: Fighter): void {
    this.attackers.delete(bot);
  }

  private referee(): void {
    for (const fighter of this.fighters) {
      if (fighter.dead !== null && fighter.lives > 0 && fighter.dead >= this.respawnWait) this.respawn(fighter);
    }
    if (this.objective) {
      const result = this.objective.advance(TICK);
      if (!result) return;
      this.phase = 'over';
      this.winner = result === 'draw' ? null : result;
      this.events.push({ type: 'over', winner: this.winner });
      return;
    }
    const lost = (['red', 'serpiente'] as const).filter((name) => this.team(name).every(({ out }) => out));
    if (lost.length) {
      this.phase = 'over';
      this.winner = lost.length === 2 ? null : rival(lost[0]);
      this.events.push({ type: 'over', winner: this.winner });
      return;
    }
    for (const name of ['red', 'serpiente'] as const) {
      const left = this.team(name).filter(({ out }) => !out);
      if (left.length !== 1 || left[0].lives !== 1 || !left[0].alive) continue;
      if (this.noticed[name] === -Infinity) this.events.push({ type: 'lastStand', fighter: left[0] });
      if (this.time - this.noticed[name] < RULES.lastStandNotice) continue;
      this.noticed[name] = this.time;
      this.events.push({ type: 'reveal', fighter: left[0] });
    }
  }

  private respawn(fighter: Fighter): void {
    const [x, y, z] = this.returnPoint(fighter);
    const enemies = this.team(rival(fighter.team)).filter(({ alive }) => alive);
    const near = enemies.sort((a, b) => Math.hypot(a.body.x - x, a.body.z - z) - Math.hypot(b.body.x - x, b.body.z - z))[0];
    const [tx, tz] = near ? [near.body.x, near.body.z] : [96, 90];
    fighter.revive(x, y, z, Math.atan2(-(tx - x), -(tz - z)));
    this.brains.get(fighter)?.reset();
    this.events.push({ type: 'respawn', fighter });
  }

  private returnPoint(fighter: Fighter): Point {
    const living = (name: TeamName) => this.team(name).filter((other) => other.alive && other !== fighter);
    const enemies = living(rival(fighter.team));
    const friends = living(fighter.team);
    const nearest = (list: Fighter[], x: number, z: number) =>
      Math.min(...list.map(({ body }) => Math.hypot(body.x - x, body.z - z)), 400);
    const spots = RETURNS.map(([x, z]) => {
      const y = this.floor(x, z);
      const top: Point = [x, y + PLAYER_HEIGHT * 0.8, z];
      const danger = nearest(enemies, x, z);
      const taken = nearest([...friends, ...enemies], x, z) < 2;
      const hidden = danger > RETURN_DISTANCE && !taken && enemies.every((enemy) => !this.solids.clear(enemy.eye, top));
      return { point: [x, y, z] as Point, danger, taken, hidden, company: this.objective?.returnCost(fighter, x, z) ?? (friends.length ? nearest(friends, x, z) : -danger) };
    });
    const safe = spots.filter(({ hidden }) => hidden);
    if (safe.length) return safe.reduce((a, b) => (b.company < a.company ? b : a)).point;
    const free = spots.filter(({ taken }) => !taken);
    return (free.length ? free : spots).reduce((a, b) => (b.danger > a.danger ? b : a)).point;
  }
}

const ahead = ([x, y, z]: Point, [dx, dy, dz]: Point, distance: number): Point => [x + dx * distance, y + dy * distance, z + dz * distance];

const along = (from: Point, to: Point, [dx, dy, dz]: Point) => (to[0] - from[0]) * dx + (to[1] - from[1]) * dy + (to[2] - from[2]) * dz;

function alongLine(origin: Point, direction: Point, point: Point): number {
  const near = ahead(origin, direction, Math.max(0, along(origin, point, direction)));
  return Math.hypot(near[0] - point[0], near[1] - point[1], near[2] - point[2]);
}

function sphere(origin: Point, direction: Point, center: Point, radius: number): number {
  const middle = along(origin, center, direction);
  const gap = (origin[0] - center[0]) ** 2 + (origin[1] - center[1]) ** 2 + (origin[2] - center[2]) ** 2 - middle * middle;
  if (gap > radius * radius) return Infinity;
  const enter = middle - Math.sqrt(radius * radius - gap);
  return enter >= 0 ? enter : Infinity;
}

// Capsule: the closest point between the shot and the axis of the body.
function capsule(origin: Point, direction: Point, from: Point, to: Point, radius: number): number {
  const axis: Point = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const offset: Point = [origin[0] - from[0], origin[1] - from[1], origin[2] - from[2]];
  const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const a = dot(axis, axis);
  const b = dot(axis, direction);
  const c = dot(axis, offset);
  const d = dot(direction, offset);
  const scale = a - b * b;
  let share = scale > 1e-9 ? (c - b * d) / scale : 0;
  share = Math.min(1, Math.max(0, share));
  return sphere(origin, direction, ahead(from, axis, share), radius);
}

export function falloff(table: readonly (readonly [number, number])[], distance: number): number {
  for (let i = 0; i < table.length; i++) {
    const [far, low] = table[i];
    if (distance > far) continue;
    if (i === 0) return low;
    const [near, high] = table[i - 1];
    return high + ((low - high) * (distance - near)) / (far - near);
  }
  return table[table.length - 1][1];
}

