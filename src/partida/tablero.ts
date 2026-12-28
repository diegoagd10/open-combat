import { Aim, DamageRing } from '../efectos/pantalla';
import type { Fighter } from './combatiente';
import { RULES, TEAMS, THROW, WEAPONS, type TeamName } from './datos';
import { clockFace, type Mark, type Objective } from './modos';
import type { Match } from './partida';
import { TALLY, markText, moveText, nameOf, standingText, taskText } from './words';

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const FEED = 4;
const FEED_TIME = 9000;

function put(id: string, text: string): void {
  const element = get(id);
  if (element.textContent !== text) element.textContent = text;
}

const show = (id: string, visible: boolean) => {
  get(id).hidden = !visible;
};

function item(tag: string, text: string, className = ''): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}


const rival = (team: TeamName): TeamName => (team === 'red' ? 'serpiente' : 'red');

export const livesLeft = (count: number) => (count === 1 ? '1 life left' : `${count} lives left`);

export class Board {
  readonly aim = new Aim(get('aim'));
  readonly ring = new DamageRing(get('damage'));
  private readonly badges = new Map<Fighter, HTMLElement>();
  private readonly labels = new Map<Fighter, HTMLElement>();
  private readonly pins = new Map<string, HTMLElement>();
  private notices: { text: string; seconds: number }[] = [];
  private noticeLeft = 0;

  begin(match: Match): void {
    this.danger(null, 1);
    const { player, objective } = match;
    get('marks').replaceChildren();
    this.pins.clear();
    show('teams', !objective);
    show('goal', objective !== null);
    show('task', false);
    show('lives', !objective);
    get('feed').replaceChildren();
    get('names').replaceChildren();
    get('teams').replaceChildren();
    get('teams').classList.toggle('crowded', match.size > 4);
    this.badges.clear();
    this.labels.clear();
    this.notices = [];
    this.noticeLeft = 0;
    get('notice').classList.remove('on');
    for (const team of [player.team, player.team === 'red' ? 'serpiente' : 'red'] as TeamName[]) {
      const row = item('div', '', `team ${team}`);
      for (const fighter of match.team(team)) {
        const badge = item('i', '');
        this.badges.set(fighter, badge);
        row.append(badge);
        if (team !== player.team || fighter === player) continue;
        const label = item('span', nameOf(fighter), team);
        this.labels.set(fighter, label);
        get('names').append(label);
      }
      get('teams').append(row);
    }
  }

  update(match: Match, seconds: number): void {
    const { player } = match;
    const { weapon, slot } = player;
    const health = Math.ceil(player.health);
    get<HTMLMeterElement>('health').value = health;
    put('points', String(health));
    this.ring.setHealth(player.alive ? player.health : RULES.health);
    put('lives', player.lives === 1 ? 'LAST LIFE' : `${player.lives} LIVES`);
    get('lives').classList.toggle('last', player.lives <= 1);
    put('held', weapon.label);
    put('stored', WEAPONS[player.stored].label);
    put('ammo', String(player.ammo[slot]));
    const low = player.ammo[slot] < weapon.magazine / 4;
    get('gun').classList.toggle('low', low);
    show('reload', low && player.reload === null && player.alive);
    show('life', player.alive);
    show('gun', player.alive);
    show('aim', player.alive);
    show('grenade', player.alive);
    put('grenade-count', String(player.grenades));
    get('grenade').classList.toggle('none', player.grenades === 0);
    const holding = player.toss !== null && player.toss.time <= THROW.hold;
    put('grenade-hint', player.grenades === 0 && !player.toss ? 'None left' : holding ? 'Release to throw · right click cancels' : 'Hold G');
    get('aim').querySelector<SVGElement>('.cross')!.style.scale = String(0.6 + player.spread * 0.22);
    for (const [fighter, badge] of this.badges) {
      const text = fighter.out ? '✕' : String(fighter.lives);
      if (badge.textContent !== text) badge.textContent = text;
      badge.classList.toggle('down', !fighter.alive);
      badge.classList.toggle('out', fighter.out);
    }
    if (this.noticeLeft > 0 && (this.noticeLeft -= seconds) <= 0) get('notice').classList.remove('on');
    if (this.noticeLeft <= 0 && this.notices.length) {
      const { text, seconds: time } = this.notices.shift()!;
      put('notice', text);
      get('notice').classList.add('on');
      this.noticeLeft = time;
    }
  }

  goal(match: Match): void {
    const { objective, player } = match;
    if (!objective) return;
    const sections = get('goal').querySelectorAll('section');
    for (const [i, team] of [player.team, rival(player.team)].entries()) {
      const standing = objective.standing(team);
      const { clock, share, live } = standing;
      const [title, output, bar, small] = sections[i].children as unknown as HTMLElement[];
      sections[i].className = `${team}${live ? ' live' : ''}`;
      title.textContent = TEAMS[team].label;
      output.textContent = clockFace(clock);
      bar.style.transform = `scaleX(${share})`;
      small.textContent = standingText(standing);
    }
    get('goal').querySelector('time')!.textContent = clockFace(Math.max(0, objective.limit - Math.max(0, match.time)));
    get('goal').querySelector('em')!.textContent = moveText(objective);
    this.task(objective, player);
  }

  private task(objective: Objective, player: Fighter): void {
    const task = objective.task(player);
    show('task', task !== null);
    if (!task) return;
    const [label, bar] = get('task').children as unknown as HTMLElement[];
    label.textContent = taskText(task);
    bar.style.transform = `scaleX(${Math.min(1, task.share)})`;
  }

  pin(mark: Mark, place: { x: number; y: number }, distance: number): void {
    const { id, team, locked = false } = mark;
    let pin = this.pins.get(id);
    if (!pin) {
      pin = item('span', '');
      pin.append(item('b', ''), item('small', ''));
      this.pins.set(id, pin);
      get('marks').append(pin);
    }
    pin.className = `${team ?? ''}${locked ? ' locked' : ''}`;
    pin.hidden = false;
    pin.children[0].textContent = markText(mark);
    pin.children[1].textContent = `${Math.round(distance)} m`;
    pin.style.transform = `translate(${place.x}px, ${place.y}px) translate(-50%, -50%)`;
  }

  unpin(kept: ReadonlySet<string>): void {
    for (const [id, pin] of this.pins) if (!kept.has(id)) pin.hidden = true;
  }

  notice(text: string, seconds = 2.5): void {
    this.notices.push({ text, seconds });
  }

  // A notice that must be seen right away, like the starting countdown.
  now(text: string, seconds: number): void {
    this.notices = [];
    this.noticeLeft = 0;
    this.notice(text, seconds);
  }

  danger(near: { angle: number; distance: number } | null, reach: number): void {
    show('danger', near !== null);
    if (!near) return;
    const element = get('danger');
    element.style.setProperty('--turn', `${near.angle}rad`);
    element.classList.toggle('close', near.distance < reach);
    put('danger-far', `${Math.max(1, Math.round(near.distance))} m`);
  }

  covered(on: boolean): void {
    show('covered', on);
  }

  scope(on: boolean): void {
    show('scope', on);
    document.body.classList.toggle('scoped', on);
  }

  down(shooter: Fighter, victim: Fighter, weapon: string): void {
    const line = document.createElement('li');
    const fallen = item('b', nameOf(victim), victim.team);
    if (shooter === victim) line.append(fallen, ` · own ${weapon}`);
    else line.append(item('b', nameOf(shooter), shooter.team), ` ${weapon} `, fallen);
    const feed = get('feed');
    feed.prepend(line);
    while (feed.children.length > FEED) feed.lastElementChild!.remove();
    setTimeout(() => line.remove(), FEED_TIME);
  }

  // `watched`: who the camera follows while you wait.
  // `falling`: the camera still shows the fall.
  waiting(match: Match, falling: boolean, watched: Fighter | null, killer: string): void {
    const { player } = match;
    const on = !player.alive && match.phase !== 'over';
    show('wait', on);
    if (!on) return;
    put('fallen', killer ? `TAKEN DOWN BY ${killer.toUpperCase()}` : '');
    show('watching', !falling);
    if (watched) put('watching', `Watching ${nameOf(watched)} · ${Math.ceil(watched.health)} health · click to switch`);
    else {
      const next = match.team(player.team).filter(({ dead, lives }) => dead !== null && lives > 0).sort((a, b) => b.dead! - a.dead!)[0];
      put('watching', next && next !== player ? `Nobody standing. ${nameOf(next)} respawns in ${this.left(match, next)} s` : match.size === 1 ? '' : 'Nobody standing on your team');
    }
    const returning = player.lives > 0;
    show('count', returning);
    put('count', String(this.left(match, player)));
    put('left', match.objective ? '' : returning ? livesLeft(player.lives) : 'No lives left. Watch the end or press Esc to leave');
  }

  left(match: Match, fighter: Fighter): number {
    return Math.max(0, Math.ceil(match.respawnWait - (fighter.dead ?? 0)));
  }

  label(fighter: Fighter, place: { x: number; y: number } | null): void {
    const label = this.labels.get(fighter);
    if (!label) return;
    label.hidden = !place;
    if (place) label.style.transform = `translate(${place.x}px, ${place.y}px)`;
  }

  get labelled(): Iterable<Fighter> {
    return this.labels.keys();
  }

  table(match: Match): HTMLElement {
    const teams = [match.player.team, match.player.team === 'red' ? 'serpiente' : 'red'] as TeamName[];
    if (match.size <= 4) return this.rows(match, teams);
    const pair = item('div', '', 'tables');
    pair.append(...teams.map((team) => this.rows(match, [team])));
    return pair;
  }

  private rows(match: Match, teams: readonly TeamName[]): HTMLTableElement {
    const table = document.createElement('table');
    for (const team of teams) {
      const head = table.insertRow();
      for (const text of [TEAMS[team].label, 'Takedowns', TALLY[match.objective?.name ?? 'combate']]) head.append(item('th', text));
      for (const fighter of match.team(team)) {
        const row = table.insertRow();
        row.className = `${team}${fighter === match.player ? ' me' : ''}${fighter.out ? ' gone' : ''}`;
        for (const text of [nameOf(fighter), fighter.downs, match.objective?.score(fighter) ?? fighter.lives]) row.insertCell().textContent = String(text);
      }
    }
    return table;
  }
}
