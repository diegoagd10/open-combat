import type { Fighter } from './combatiente';
import { CAPTURE, LANES, TEAMS, type ModeName, type TeamName } from './datos';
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

export type FlagNews = 'taken' | 'dropped' | 'planted' | 'recovered' | 'returned';
export type ZoneNews = 'moved' | 'seized';
export type News = FlagNews | ZoneNews;

export interface Objective {
  readonly name: ModeName;
  readonly respawnWait: number;
  readonly tally: string;
  readonly limit: number;
  readonly remark: string;
  advance(seconds: number): TeamName | 'draw' | null;
  order(fighter: Fighter, index: number): Order | null;
  returnCost(fighter: Fighter, x: number, z: number): number;
  standing(team: TeamName): Standing;
  score(fighter: Fighter): string;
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
  recovering: number;
  rescuer: Fighter | null;
}

export const SIDES = ['red', 'serpiente'] as const;
export const other = (team: TeamName): TeamName => (team === 'red' ? 'serpiente' : 'red');

export function within({ body }: Fighter, [x, y, z]: Point, reach: number): boolean {
  return Math.abs(body.y - y) < 1.6 && Math.hypot(body.x - x, body.z - z) < reach;
}

export const clockFace = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function roam([x, y, z]: Point, index: number, time: number, { near, far, shift }: { near: number; far: number; shift: number }): Point {
  const round = Math.floor(time / shift) + index;
  const turn = round * 2.4;
  const reach = near + ((round * 0.62) % 1) * (far - near);
  return [x + Math.cos(turn) * reach, y, z + Math.sin(turn) * reach];
}

const away = ({ body }: Fighter, [x, , z]: Point) => Math.hypot(body.x - x, body.z - z);

export class FlagObjective implements Objective {
  readonly name = 'bandera';
  readonly respawnWait = CAPTURE.respawnWait;
  readonly tally = 'Flags';
  readonly limit = CAPTURE.limit;
  readonly remark = '';
  readonly banners: Record<TeamName, Banner>;

  constructor(private readonly match: Match, homes: Record<TeamName, Point>) {
    const banner = (team: TeamName): Banner => ({
      team, home: homes[team], point: homes[team], state: 'home', carrier: null, left: 0, held: 0, best: 0, recovering: 0, rescuer: null,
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
    const { match } = this;
    const { carrier } = banner;
    if (carrier) {
      if (!carrier.alive) {
        this.drop(banner, carrier);
        return;
      }
      const { x, y, z } = carrier.body;
      banner.point = [x, y, z];
      if (within(carrier, this.stand(carrier.team), CAPTURE.plantReach)) this.plant(banner, carrier);
      return;
    }
    if (banner.state === 'held') {
      banner.held += seconds;
      banner.best = Math.max(banner.best, banner.held);
    }
    if (banner.state !== 'home') {
      const owner = this.closest(banner, banner.team);
      if (owner && banner.state === 'dropped') {
        this.restore(banner, 'recovered', owner);
        return;
      }
      banner.rescuer = owner;
      banner.recovering = owner ? banner.recovering + seconds : 0;
      if (banner.recovering >= CAPTURE.recover) {
        this.restore(banner, 'recovered', owner);
        return;
      }
    }
    if (banner.state === 'dropped' && (banner.left -= seconds) <= 0) {
      this.restore(banner, 'returned', null);
      return;
    }
    const thief = banner.state === 'held' ? null : this.closest(banner, other(banner.team));
    if (!thief) return;
    banner.state = 'carried';
    banner.carrier = thief;
    thief.laden = true;
    match.tell('taken', banner.team, thief);
  }

  private closest(banner: Banner, team: TeamName): Fighter | null {
    const near = this.match.team(team).filter((fighter) => fighter.alive && !fighter.laden && within(fighter, banner.point, CAPTURE.touch));
    return near.sort((a, b) => away(a, banner.point) - away(b, banner.point))[0] ?? null;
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
    banner.held = banner.recovering = 0;
    banner.carrier = null;
    carrier.laden = false;
    carrier.scored++;
    this.match.tell('planted', banner.team, carrier);
  }

  private restore(banner: Banner, news: FlagNews, fighter: Fighter | null): void {
    Object.assign(banner, { state: 'home', point: banner.home, held: 0, recovering: 0, carrier: null, rescuer: null });
    this.match.tell(news, banner.team, fighter);
  }

  private stand(team: TeamName): Point {
    const [x, y, z] = this.banners[team].home;
    return [x + CAPTURE.trophy, y, z];
  }

  returnCost({ team }: Fighter, x: number, z: number): number {
    const { home } = this.banners[team];
    return Math.hypot(home[0] - x, home[2] - z);
  }

  order(fighter: Fighter, index: number): Order {
    const { team } = fighter;
    const own = this.banners[team];
    const prize = this.banners[other(team)];
    const to = (point: Point, urgent = false): Order => ({ point, urgent });
    if (prize.carrier === fighter) return to(this.stand(team), true);
    const near = (banner: Banner) => away(fighter, banner.point);
    if (own.state === 'dropped' && near(own) < CAPTURE.rush) return to(own.point, true);
    if (own.state === 'held' && near(own) < CAPTURE.rush) return to(own.point, true);
    if ((prize.state === 'home' || prize.state === 'dropped') && near(prize) < CAPTURE.rush) return to(prize.point, true);
    const raid = () => to(this.approach(fighter, index, prize.point));
    const guard = () => to(this.around(own.home, index));
    const lost = own.state !== 'home';
    if (prize.state === 'held') {
      if (lost) return index % 2 ? guard() : to(own.point);
      return index % 4 === 3 ? to(this.around(prize.home, index)) : guard();
    }
    if (lost) return index % 2 ? raid() : to(own.point);
    return index % 4 === 1 ? guard() : raid();
  }

  private approach(fighter: Fighter, index: number, goal: Point): Point {
    const lane = LANES[(index + fighter.lapses) % LANES.length];
    if (!lane) return goal;
    const [x, z] = lane;
    const ahead = Math.hypot(goal[0] - x, goal[2] - z);
    return away(fighter, goal) > ahead + 6 ? [x, goal[1], z] : goal;
  }

  private around(point: Point, index: number): Point {
    return roam(point, index, this.match.time, CAPTURE);
  }

  standing(team: TeamName): Standing {
    const { state, carrier, left, held } = this.banners[other(team)];
    const text = {
      home: 'No flag yet',
      carried: `${carrier?.name} ${carrier?.human ? 'have' : 'has'} the flag`,
      dropped: `Flag on the ground · ${Math.ceil(left)} s`,
      held: 'Holding the flag',
    }[state];
    return { clock: Math.max(0, CAPTURE.hold - held), share: held / CAPTURE.hold, text, live: state === 'held' };
  }

  score({ scored }: Fighter): string {
    return String(scored);
  }

  marks(viewer: Fighter): Mark[] {
    const own = this.banners[viewer.team];
    const prize = this.banners[other(viewer.team)];
    const marks: Mark[] = [];
    if (prize.carrier === viewer) marks.push({ id: 'base', team: viewer.team, text: 'Bring it here', point: this.stand(viewer.team) });
    else {
      const text = { home: 'Take', carried: 'Escort', dropped: 'Pick up', held: 'Hold' }[prize.state];
      marks.push({ id: prize.team, team: prize.team, text, point: prize.point });
    }
    if (prize.carrier === viewer && own.state === 'home') return marks;
    const text = { home: 'Defend', carried: 'Stop', dropped: 'Recover', held: 'Recover' }[own.state];
    marks.push({ id: own.team, team: own.team, text, point: own.point });
    return marks;
  }

  task(viewer: Fighter): Task | null {
    const own = this.banners[viewer.team];
    const prize = this.banners[other(viewer.team)];
    if (own.rescuer === viewer && own.state === 'held') return { text: 'Recovering your flag', share: own.recovering / CAPTURE.recover };
    if (prize.rescuer && prize.state === 'held') return { text: `${TEAMS[prize.team].label} is recovering its flag`, share: prize.recovering / CAPTURE.recover };
    return null;
  }
}
