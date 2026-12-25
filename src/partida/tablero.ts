import { Aim, DamageRing } from '../efectos/pantalla';
import type { Fighter } from './combatiente';
import { RULES, TEAMS, WEAPONS, type TeamName } from './datos';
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

export const livesLeft = (count: number) => (count === 1 ? 'Te queda 1 vida' : `Te quedan ${count} vidas`);

export class Board {
  readonly aim = new Aim(get('aim'));
  readonly ring = new DamageRing(get('damage'));
  private readonly badges = new Map<Fighter, HTMLElement>();
  private readonly labels = new Map<Fighter, HTMLElement>();
  private notices: { text: string; seconds: number }[] = [];
  private noticeLeft = 0;

  begin(match: Match): void {
    const { player } = match;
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
    put('lives', player.lives === 1 ? 'ÚLTIMA VIDA' : `${player.lives} VIDAS`);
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

  // Un aviso que debe verse ya, como la cuenta de inicio.
  now(text: string, seconds: number): void {
    this.notices = [];
    this.noticeLeft = 0;
    this.notice(text, seconds);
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
    line.append(item('b', shooter.name, shooter.team), ` ${weapon} `, item('b', victim.name, victim.team));
    const feed = get('feed');
    feed.prepend(line);
    while (feed.children.length > FEED) feed.lastElementChild!.remove();
    setTimeout(() => line.remove(), FEED_TIME);
  }

  // `watched`: a quién sigue la cámara mientras esperas.
  // `falling`: la cámara todavía muestra la caída.
  waiting(match: Match, falling: boolean, watched: Fighter | null, killer: string): void {
    const { player } = match;
    const on = !player.alive && match.phase !== 'over';
    show('wait', on);
    if (!on) return;
    put('fallen', killer ? `TE DERRIBÓ ${killer.toUpperCase()}` : '');
    show('watching', !falling);
    if (watched) put('watching', `Ves a ${watched.name} · ${Math.ceil(watched.health)} de vida · clic para cambiar`);
    else {
      const next = match.team(player.team).filter(({ dead, lives }) => dead !== null && lives > 0).sort((a, b) => b.dead! - a.dead!)[0];
      put('watching', next && next !== player ? `Nadie en pie. ${next.name} revive en ${this.left(next)} s` : 'Nadie en pie en tu equipo');
    }
    const returning = player.lives > 0;
    show('count', returning);
    put('count', String(this.left(player)));
    put('left', returning ? livesLeft(player.lives) : 'Sin vidas. Puedes ver el final o salir con Esc');
  }

  left(fighter: Fighter): number {
    return Math.max(0, Math.ceil(RULES.respawnWait - (fighter.dead ?? 0)));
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
      for (const text of [TEAMS[team].label, 'Derribos', 'Vidas']) head.append(item('th', text));
      for (const fighter of match.team(team)) {
        const row = table.insertRow();
        row.className = `${team}${fighter === player ? ' me' : ''}${fighter.out ? ' gone' : ''}`;
        for (const text of [fighter.name, fighter.downs, fighter.lives]) row.insertCell().textContent = String(text);
      }
    }
    return table;
  }
}
