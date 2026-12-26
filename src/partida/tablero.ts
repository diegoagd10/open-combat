import { Aim, DamageRing } from '../efectos/pantalla';
import type { Fighter } from './combatiente';
import { GRENADES, RULES, TEAMS, THROW, WEAPONS, type GrenadeName, type TeamName } from './datos';
import type { Match } from './partida';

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

const ICONS: Record<GrenadeName, string> = {
  pinata: '<path d="M16 1l4 9 10-3-6 9 6 9-10-3-4 9-4-9-10 3 6-9-6-9 10 3z"/><circle cx="16" cy="16" r="4"/>',
  copal: '<path d="M6 14h20c0 6-4 9-7 10l3 6H10l3-6c-3-1-7-4-7-10z"/><path d="M12 11c-3-4 3-5 0-9M20 11c-3-4 3-5 0-9"/>',
  cempasuchil: '<circle cx="16" cy="16" r="4"/><path d="M16 12c-5-4-4-9 0-10 4 1 5 6 0 10zM16 20c-5 4-4 9 0 10 4-1 5-6 0-10zM12 16c-4-5-9-4-10 0 1 4 6 5 10 0zM20 16c4-5 9-4 10 0-1 4-6 5-10 0zM13 13C7 13 4 9 6 6c3-2 7 1 7 7zM19 13c6 0 9-4 7-7-3-2-7 1-7 7zM13 19c-6 0-9 4-7 7 3 2 7-1 7-7zM19 19c6 0 9 4 7 7-3 2-7-1-7-7z"/>',
};

export const livesLeft = (count: number) => (count === 1 ? '1 life left' : `${count} lives left`);

export class Board {
  readonly aim = new Aim(get('aim'));
  readonly ring = new DamageRing(get('damage'));
  private readonly badges = new Map<Fighter, HTMLElement>();
  private readonly labels = new Map<Fighter, HTMLElement>();
  private notices: { text: string; seconds: number }[] = [];
  private noticeLeft = 0;
  private respawnWait = RULES.respawnWait;

  begin(match: Match, grenade: GrenadeName | null = null): void {
    get('dazzle').getAnimations().forEach((animation) => animation.cancel());
    this.haze(0);
    this.danger(null, 1);
    show('grenade', grenade !== null);
    if (grenade) {
      const color = `#${GRENADES[grenade].color.toString(16).padStart(6, '0')}`;
      get('grenade').style.setProperty('--kind', color);
      get('grenade').querySelector('svg')!.innerHTML = ICONS[grenade];
      put('grenade-name', GRENADES[grenade].label);
    }
    const { player } = match;
    this.respawnWait = match.respawnWait;
    get('feed').replaceChildren();
    get('names').replaceChildren();
    get('teams').replaceChildren();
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
        const label = item('span', fighter.name, team);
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
    if (player.grenade) {
      show('grenade', player.alive);
      put('grenade-count', match.setup.practice ? '∞' : String(player.grenades));
      get('grenade').classList.toggle('none', player.grenades === 0);
      const holding = player.toss !== null && player.toss.time <= THROW.hold;
      put('grenade-hint', player.grenades === 0 && !player.toss ? 'None left' : holding ? 'Release to throw · right click cancels' : 'Hold G');
    }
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

  notice(text: string, seconds = 2.5): void {
    this.notices.push({ text, seconds });
  }

  // A notice that must be seen right away, like the starting countdown.
  now(text: string, seconds: number): void {
    this.notices = [];
    this.noticeLeft = 0;
    this.notice(text, seconds);
  }

  dazzle(seconds: number, gentle: boolean): void {
    const element = get('dazzle');
    const peak = gentle ? 0.8 : 1;
    element.getAnimations().forEach((animation) => animation.cancel());
    element.animate(
      [
        { opacity: 0, easing: 'ease-out' },
        { opacity: peak, offset: gentle ? 0.12 : 0.03 },
        { opacity: peak * 0.96, offset: 0.4, easing: 'ease-in-out' },
        { opacity: 0 },
      ],
      { duration: seconds * 1000 + 300 },
    );
  }

  haze(amount: number): void {
    get('haze').style.opacity = String(Math.round(amount * 88) / 100);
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
    const fallen = item('b', victim.name, victim.team);
    if (shooter === victim) line.append(fallen, ` · own ${weapon}`);
    else line.append(item('b', shooter.name, shooter.team), ` ${weapon} `, fallen);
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
    if (watched) put('watching', `Watching ${watched.name} · ${Math.ceil(watched.health)} health · click to switch`);
    else {
      const next = match.team(player.team).filter(({ dead, lives }) => dead !== null && lives > 0).sort((a, b) => b.dead! - a.dead!)[0];
      put('watching', next && next !== player ? `Nobody standing. ${next.name} respawns in ${this.left(next)} s` : 'Nobody standing on your team');
    }
    const returning = player.lives > 0;
    show('count', returning);
    put('count', String(this.left(player)));
    put('left', returning ? livesLeft(player.lives) : 'No lives left. Watch the end or press Esc to leave');
  }

  left(fighter: Fighter): number {
    return Math.max(0, Math.ceil(this.respawnWait - (fighter.dead ?? 0)));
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

  table(match: Match): HTMLTableElement {
    const table = document.createElement('table');
    const { player } = match;
    for (const team of [player.team, player.team === 'red' ? 'serpiente' : 'red'] as TeamName[]) {
      const head = table.insertRow();
      for (const text of [TEAMS[team].label, 'Takedowns', 'Lives']) head.append(item('th', text));
      for (const fighter of match.team(team)) {
        const row = table.insertRow();
        row.className = `${team}${fighter === player ? ' me' : ''}${fighter.out ? ' gone' : ''}`;
        for (const text of [fighter.name, fighter.downs, fighter.lives]) row.insertCell().textContent = String(text);
      }
    }
    return table;
  }
}
