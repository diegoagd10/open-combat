import type { Fighter } from './combatiente';
import { HOTSPOT, HOTSPOTS, type TeamName } from './datos';
import { SIDES, clockFace, other, roam, within, type Mark, type Objective, type Order, type Standing, type Task } from './modos';
import type { Match } from './partida';
import type { Point } from './solidos';

export interface Zone {
  readonly name: string;
  readonly point: Point;
  readonly returns: (typeof HOTSPOTS)[number]['returns'];
}

const away = ([hx, , hz]: Point, x: number, z: number) => Math.hypot(hx - x, hz - z);

export class HotspotObjective implements Objective {
  readonly name = 'punto';
  readonly respawnWait = HOTSPOT.respawnWait;
  readonly sight = HOTSPOT.sight;
  readonly tally = 'In zone';
  readonly limit = HOTSPOT.limit;
  readonly held: Record<TeamName, number> = { red: 0, serpiente: 0 };
  readonly inside: Record<TeamName, number> = { red: 0, serpiente: 0 };
  readonly zones: readonly Zone[];
  private turn = 0;
  private owner: TeamName | null = null;

  constructor(private readonly match: Match, private readonly homes: Record<TeamName, Point>) {
    this.zones = HOTSPOTS.map(({ name, spot: [x, z], returns }) => ({ name, returns, point: [x, match.floor(x, z), z] }));
  }

  get zone(): Zone {
    return this.zones[this.turn % this.zones.length];
  }

  get next(): Zone | null {
    return this.left <= HOTSPOT.preview ? this.zones[(this.turn + 1) % this.zones.length] : null;
  }

  get left(): number {
    return Math.max(0, (this.turn + 1) * HOTSPOT.stay - Math.max(0, this.match.time));
  }

  get contested(): boolean {
    return this.inside.red > 0 && this.inside.serpiente > 0;
  }

  get holder(): TeamName | null {
    return this.contested ? null : (SIDES.find((team) => this.inside[team] > 0) ?? null);
  }

  get remark(): string {
    return `Moves in ${Math.ceil(this.left)} s`;
  }

  advance(seconds: number): TeamName | 'draw' | null {
    const { match, held } = this;
    if (this.left <= 0) {
      this.turn++;
      this.owner = null;
      match.tell('moved', null, null);
    }
    for (const team of SIDES) {
      const present = match.team(team).filter((fighter) => this.holds(fighter));
      this.inside[team] = present.length;
      for (const fighter of present) fighter.scored += seconds;
    }
    const { holder } = this;
    if (holder) {
      held[holder] += seconds;
      if (holder !== this.owner) match.tell('seized', holder, null);
      this.owner = holder;
      if (held[holder] >= HOTSPOT.goal) return holder;
    }
    if (match.time < HOTSPOT.limit) return null;
    return Math.abs(held.red - held.serpiente) < 0.05 ? 'draw' : held.red > held.serpiente ? 'red' : 'serpiente';
  }

  holds(fighter: Fighter): boolean {
    return fighter.alive && within(fighter, this.zone.point, HOTSPOT.radius);
  }

  returnCost({ team }: Fighter, x: number, z: number): number {
    const rank = this.zone.returns[this.side(team)].findIndex((spot) => spot[0] === x && spot[1] === z);
    return rank < 0 ? HOTSPOTS.length + away(this.homes[team], x, z) : rank;
  }

  private side(team: TeamName): 0 | 1 {
    return this.homes[team][2] < this.homes[other(team)][2] ? 0 : 1;
  }

  order(fighter: Fighter, index: number): Order {
    const { match, next } = this;
    const early = next !== null && index % 2 === 1 && match.size > 1;
    const { point } = early ? next : this.zone;
    return { point: roam(point, index, match.time, HOTSPOT), urgent: !early && !this.holds(fighter) && this.holder !== null && this.holder !== fighter.team };
  }

  standing(team: TeamName): Standing {
    const live = this.holder === team;
    const text = live ? 'Scoring' : this.contested ? 'Contested' : 'Out of the zone';
    return { clock: this.held[team], share: Math.min(1, this.held[team] / HOTSPOT.goal), text, live };
  }

  score({ scored }: Fighter): string {
    return clockFace(scored);
  }

  marks(viewer: Fighter): Mark[] {
    const { zone, next, holder } = this;
    const marks: Mark[] = [];
    if (!this.holds(viewer)) {
      const text = this.contested ? 'Contested' : holder === null ? 'Take' : holder === viewer.team ? 'Defend' : 'Retake';
      marks.push({ id: 'zone', team: holder, text: `${text} · ${zone.name}`, point: zone.point });
    }
    if (next) marks.push({ id: 'next', team: null, text: `Next · ${next.name}`, point: next.point });
    return marks;
  }

  task(viewer: Fighter): Task | null {
    return this.contested && this.holds(viewer) ? { text: 'Contested: nobody scores', share: this.left / HOTSPOT.stay } : null;
  }
}
