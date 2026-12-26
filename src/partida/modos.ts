import type { Fighter } from './combatiente';
import { CAPTURE, LANES, type ModeName, type TeamName } from './datos';
import type { Match } from './partida';
import type { Point } from './solidos';

export interface Order {
  point: Point;
  urgent: boolean;
}

export interface Mark {
  id: string;
  team: TeamName | null;
  text: string;
  point: Point;
  locked?: boolean;
}

export interface Standing {
  clock: number;
  share: number;
  text: string;
  live: boolean;
}

export interface Task {
  text: string;
  share: number;
}

export type News = 'taken' | 'dropped' | 'planted' | 'rescued' | 'recovered' | 'returned';

export interface Objective {
  readonly name: ModeName;
  readonly respawnWait: number;
  readonly tally: string;
  readonly limit: number;
  advance(seconds: number): TeamName | 'draw' | null;
  order(fighter: Fighter, index: number): Order | null;
  returnTo(fighter: Fighter): Point;
  standing(team: TeamName): Standing;
  marks(viewer: Fighter): Mark[];
  task(viewer: Fighter): Task | null;
}

export type FlagState = 'home' | 'carried' | 'dropped' | 'held';

export interface Banner {
  readonly team: TeamName;
  readonly home: Point;
  point: Point;
  state: FlagState;
  carrier: Fighter | null;
  left: number;
  held: number;
  best: number;
}

const SIDES = ['red', 'serpiente'] as const;
const other = (team: TeamName): TeamName => (team === 'red' ? 'serpiente' : 'red');

export function within({ body }: Fighter, [x, y, z]: Point, reach: number): boolean {
  return Math.abs(body.y - y) < 1.6 && Math.hypot(body.x - x, body.z - z) < reach;
}

const away = ({ body }: Fighter, [x, , z]: Point) => Math.hypot(body.x - x, body.z - z);

export class FlagObjective implements Objective {
  readonly name = 'bandera';
  readonly respawnWait = CAPTURE.respawnWait;
  readonly tally = 'Flags';
  readonly limit = CAPTURE.limit;
  readonly banners: Record<TeamName, Banner>;

  constructor(private readonly match: Match, homes: Record<TeamName, Point>) {
    const banner = (team: TeamName): Banner => ({
      team, home: homes[team], point: homes[team], state: 'home', carrier: null, left: 0, held: 0, best: 0,
    });
    this.banners = { red: banner('red'), serpiente: banner('serpiente') };
  }

  advance(seconds: number): TeamName | 'draw' | null {
    for (const team of SIDES) this.follow(this.banners[team], seconds);
    const winners = SIDES.filter((team) => this.banners[other(team)].held >= CAPTURE.hold);
    if (winners.length) return winners.length === 2 ? 'draw' : winners[0];
    if (this.match.time < CAPTURE.limit) return null;
    const [red, serpent] = [this.banners.serpiente.best, this.banners.red.best];
    return Math.abs(red - serpent) < 0.05 ? 'draw' : red > serpent ? 'red' : 'serpiente';
  }

  private follow(banner: Banner, seconds: number): void {
    const { carrier } = banner;
    if (carrier) {
      if (!carrier.alive) {
        this.drop(banner, carrier);
        return;
      }
      const { x, y, z } = carrier.body;
      banner.point = [x, y, z];
      const rescue = carrier.team === banner.team;
      if (!within(carrier, rescue ? banner.home : this.stand(carrier.team), CAPTURE.plantReach)) return;
      if (rescue) this.restore(banner, 'recovered', carrier);
      else this.plant(banner, carrier);
      return;
    }
    if (banner.state === 'held') {
      banner.held += seconds;
      banner.best = Math.max(banner.best, banner.held);
    }
    if (banner.state === 'dropped' && (banner.left -= seconds) <= 0) {
      this.restore(banner, 'returned', null);
      return;
    }
    const taker = this.taker(banner);
    if (!taker) return;
    banner.state = 'carried';
    banner.carrier = taker;
    taker.laden = true;
    this.match.tell(taker.team === banner.team ? 'rescued' : 'taken', banner.team, taker);
  }

  private taker({ team, state, point }: Banner): Fighter | null {
    const near = this.match.fighters.filter((fighter) => {
      if (!fighter.alive || fighter.laden || !within(fighter, point, CAPTURE.touch)) return false;
      return fighter.team === team ? state !== 'home' : state !== 'held' && !this.locked(fighter.team);
    });
    return near.sort((a, b) => away(a, point) - away(b, point))[0] ?? null;
  }

  locked(team: TeamName): boolean {
    return this.banners[team].state !== 'home';
  }

  private drop(banner: Banner, carrier: Fighter): void {
    const { x, y, z } = carrier.body;
    const { routes } = this.match;
    const node = routes.nearest(x, y, z);
    banner.point = node < 0 ? [x, y, z] : [routes.x[node], routes.y[node], routes.z[node]];
    banner.state = 'dropped';
    banner.left = CAPTURE.lost;
    banner.carrier = null;
    carrier.laden = false;
    this.match.tell('dropped', banner.team, carrier);
  }

  private plant(banner: Banner, carrier: Fighter): void {
    banner.point = this.stand(carrier.team);
    banner.state = 'held';
    if (!CAPTURE.resume) banner.held = 0;
    banner.carrier = null;
    carrier.laden = false;
    carrier.scored++;
    this.match.tell('planted', banner.team, carrier);
  }

  private restore(banner: Banner, news: News, fighter: Fighter | null): void {
    if (banner.carrier) banner.carrier.laden = false;
    Object.assign(banner, { state: 'home', point: banner.home, held: 0, carrier: null, left: 0 });
    this.match.tell(news, banner.team, fighter);
  }

  private stand(team: TeamName): Point {
    const [x, y, z] = this.banners[team].home;
    return [x + CAPTURE.trophy, y, z];
  }

  returnTo({ team }: Fighter): Point {
    return this.banners[team].home;
  }

  order(fighter: Fighter, index: number): Order {
    const { team } = fighter;
    const own = this.banners[team];
    const prize = this.banners[other(team)];
    const to = (point: Point, urgent = false): Order => ({ point, urgent });
    if (own.carrier === fighter) return to(own.home, true);
    if (prize.carrier === fighter) return to(this.stand(team), true);
    const guard = () => to(this.around(own.home, index));
    if (own.state !== 'home') {
      if (own.carrier?.team === team) return index % 2 ? to(own.point) : guard();
      const close = away(fighter, own.point) < CAPTURE.rush;
      return close ? to(own.point, true) : to(this.approach(fighter, index, own.point));
    }
    if (prize.state === 'held') return guard();
    if (prize.carrier) return index % 2 || prize.carrier.team !== team ? to(prize.point) : guard();
    if (away(fighter, prize.point) < CAPTURE.rush) return to(prize.point, true);
    return index % 4 === 1 ? guard() : to(this.approach(fighter, index, prize.point));
  }

  private approach(fighter: Fighter, index: number, goal: Point): Point {
    const lane = LANES[(index + fighter.lapses) % LANES.length];
    if (!lane) return goal;
    const [x, z] = lane;
    const ahead = Math.hypot(goal[0] - x, goal[2] - z);
    return away(fighter, goal) > ahead + 6 ? [x, goal[1], z] : goal;
  }

  private around([x, y, z]: Point, index: number): Point {
    const round = Math.floor(this.match.time / CAPTURE.shift) + index;
    const turn = round * 2.4;
    const reach = 3 + ((round * 0.62) % 1) * CAPTURE.guard;
    return [x + Math.cos(turn) * reach, y, z + Math.sin(turn) * reach];
  }

  standing(team: TeamName): Standing {
    const { state, carrier, left, held } = this.banners[other(team)];
    const holder = `${carrier?.name} ${carrier?.human ? 'have' : 'has'}`;
    const text = {
      home: this.locked(team) ? 'Must recover its flag' : 'No flag yet',
      carried: carrier?.team === team ? `${holder} the flag` : `${carrier?.name} took it back`,
      dropped: `Flag on the ground · ${Math.ceil(left)} s`,
      held: 'Holding the flag',
    }[state];
    return { clock: Math.max(0, CAPTURE.hold - held), share: held / CAPTURE.hold, text, live: state === 'held' };
  }

  marks(viewer: Fighter): Mark[] {
    const { team } = viewer;
    const own = this.banners[team];
    const prize = this.banners[other(team)];
    if (prize.carrier === viewer) return [{ id: 'base', team, text: 'Bring it here', point: this.stand(team) }];
    if (own.carrier === viewer) return [{ id: 'base', team, text: 'Take it home', point: own.home }];
    const rescue = own.carrier?.team === team;
    const mine = { home: 'Defend', carried: rescue ? 'Escort' : 'Stop', dropped: 'Recover', held: 'Recover' }[own.state];
    const theirs = { home: 'Take', carried: prize.carrier?.team === team ? 'Escort' : 'Stop', dropped: 'Pick up', held: 'Hold' }[prize.state];
    const locked = this.locked(team);
    return [
      { id: prize.team, team: prize.team, text: locked ? 'Locked: recover yours first' : theirs, point: prize.point, locked },
      { id: own.team, team, text: mine, point: own.point },
    ];
  }

  task(viewer: Fighter): Task | null {
    const { team } = viewer;
    const prize = this.banners[other(team)];
    if (!this.locked(team) || !within(viewer, prize.point, CAPTURE.warn)) return null;
    return { text: 'You cannot take it: your flag is away', share: 0 };
  }
}
