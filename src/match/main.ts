import * as THREE from 'three';
import './match.css';
import { SHOTS } from '../efectos/estilos';
import { MuzzleFlash } from '../efectos/fogonazo';
import { Particles, type Surface } from '../efectos/particulas';
import { connectToMenu } from '../frame';
import { enterFullscreen } from '../fullscreen';
import { readChoice, readSettings, saveChoice } from '../menu/settings';
import { QUALITY, ModelLoader, World, createRenderer, type Quality } from '../mundo';
import { createView } from '../view';
import { MAP_SIZE, ZONES, buildMap } from '../zocalo';
import { Armory } from './weapons';
import type { Fighter } from './fighter';
import { ShoulderCamera } from './camera';
import { SEEDS, chance } from './chance';
import { coverBoxes } from './cover';
import { BLAST, CAPTURE, CHARACTERS, MODES, PINATA, RULES, SKILLS, SWAP, TEAMS, VIEW, WEAPONS, type CharacterName } from './data';
import { Controls, type Sight } from './input';
import { Blasts } from './blasts';
import { Figure, Kit } from './figure';
import type { FlagNews } from './modes';
import { Props } from './objectives';
import { Match, TICK, type MatchEvent } from './match';
import { Plan } from './plan';
import type { HotspotObjective } from './hotspot';
import { Routes, mapSignature } from './routes';
import routesUrl from './routes.bin?url';
import { Solids, type Point } from './solids';
import { Soundscape } from './sound';
import { Board, livesLeft } from './scoreboard';
import { nameOf } from './words';

const LENS = VIEW.walk.lens;
// How far up and down the player can aim.
const TILT = 1.45;
const FALL_VIEW = 2.9;
const RESULTS_WAIT = 3.2;
const COMBAT_REACH = 30;
const CALM = 8;
const NAMES_REACH = 70;
const SPARKS_REACH = 60;
const SCOPED = 0.92;
const SHAKE = 0.5;
const DEAF = 1.6;
const DANGER_REACH = 8;
const OWN_DANGER = 0.8;

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const settings = readSettings();
const choice = readChoice();
const quality = settings.quality as Quality;
get('layout').textContent = settings.layout;
const kicker = choice.mode === 'combate' ? `${choice.size} VS ${choice.size} MATCH` : `${MODES[choice.mode].label.toUpperCase()} · ${choice.size} VS ${choice.size}`;
get('kicker').textContent = kicker;

const calm = matchMedia('(prefers-reduced-motion: reduce)');

const map = buildMap();
const solidBoxes = map.boxes.filter((box) => box.solid);
const solids = new Solids(solidBoxes, MAP_SIZE.width, MAP_SIZE.depth, coverBoxes(map));
const world = new World(map, quality);
const { scene } = world;
const renderer = createRenderer(quality);
connectToMenu(renderer);
const view = createView(renderer, scene, map.boxes, quality === 'Ultra');
get('view').append(renderer.domElement);
const camera = new THREE.PerspectiveCamera(LENS, 1, 0.05, 400);
const controls = new Controls(renderer.domElement, settings);
const board = new Board();
const plan = new Plan(solidBoxes);
const sounds = new Soundscape(settings.volume / 100, settings.effects / 100);
const armory = new Armory();
const particles = new Particles();
const flashes = Array.from({ length: 6 }, (_, i) => new MuzzleFlash(particles, i === 0));
const blasts = new Blasts(particles, solids);
const props = new Props();
scene.add(props.root, particles.root, blasts.root, ...flashes.map(({ root }) => root));

let routes: Routes;
let kits: Record<CharacterName, Kit>;
let match: Match | null = null;
let figures = new Map<Fighter, Figure>();
let watched: Fighter | null = null;
let killer = '';
let running = false;
let clock = 0;
let lastCombat = -Infinity;
let overFor = 0;
let lens = LENS;
let counted = 0;
let looked = 0;
let shaken = 0;
let deaf = 0;
const shoulder = new ShoulderCamera(camera, solids);
const watchLook = { yaw: 0, pitch: 0 };

function begin(): void {
  for (const figure of figures.values()) figure.dispose();
  const seed = Math.floor(Math.random() * SEEDS);
  match = new Match(solids, routes, {
    team: choice.team,
    character: choice.character,
    weapons: choice.weapons,
    difficulty: choice.difficulty,
    mode: choice.mode,
    size: choice.size,
    lives: choice.lives,
    south: choice.played % 2 === 1,
    human: true,
    random: chance(seed),
    seed,
  });
  figures = new Map(match.fighters.map((fighter) => [fighter, new Figure(kits[fighter.character], armory, fighter)]));
  for (const { root } of figures.values()) scene.add(root);
  for (const figure of figures.values()) figure.hold(blasts.make());
  blasts.begin();
  props.begin(match.objective);
  shaken = deaf = 0;
  watched = null;
  killer = '';
  clock = overFor = 0;
  lastCombat = -Infinity;
  counted = RULES.countdown + 1;
  controls.face(match.player.look.yaw);
  shoulder.cut();
  board.begin(match);
  get('hud').hidden = false;
  sounds.muffled(false);
  sounds.heartbeat(false);
  sounds.music('intro');
}

const zoneOf = ({ body }: Fighter) => {
  const place = ZONES.find(
    ({ area: [x0, z0, x1, z1], underground: below = false }) =>
      below === body.y < -2 && body.x >= x0 && body.x <= x1 && body.z >= z0 && body.z <= z1,
  );
  return `${place?.name ?? 'Street'}${body.y > 3.5 ? ', upper floor' : ''}`;
};

const HANDLING = {
  reload: ({ held }: Fighter) => [[`recarga-${held}`, 0]] as const,
  swap: () => [['guardar', 0.28], ['sacar', SWAP.change]] as const,
};

function shot(event: Extract<MatchEvent, { type: 'shot' }>): void {
  const { shooter, weapon, impacts } = event;
  const own = shooter === match!.player;
  const { beam, flash: style, kick } = SHOTS[weapon];
  const from = new THREE.Vector3(...event.muzzle);
  const figure = figures.get(shooter)!;
  const near = camera.position.distanceTo(from) < SPARKS_REACH;
  if (shooter.aim > 0.8 && !(own && scoped())) figure.muzzle(from);
  // Over cover the shot does not leave from the barrel, and its trail does not cross the cover either.
  const start = new THREE.Vector3(...event.muzzle);
  if (start.distanceTo(from) < 0.3) start.copy(from);
  const first = new THREE.Vector3(...impacts[0].point);
  const way = first.sub(from).normalize();
  if (!(own && scoped())) (flashes.find(({ busy }, i) => !busy && (i > 0 || own)) ?? flashes[own ? 0 : 1]).fire(style, from, way);
  sounds.shot(weapon, event.muzzle, own);
  if (own) board.aim.kick(kick);
  const heard = new Set<string>();
  for (const { point, normal, surface } of impacts) {
    const end = new THREE.Vector3(...point);
    particles.beam(start, end, style.color, beam.width * (own ? 1 : 1.6), beam.life);
    if (!surface || !near) continue;
    const ground = solids.ray(point[0], point[1] + 0.05, point[2], 0, -1, 0, 30);
    particles.impact(surface as Surface, end, new THREE.Vector3(...normal), style.color, point[1] - ground.distance, impacts.length > 1 ? 0.35 : 1);
    if (heard.has(surface)) continue;
    heard.add(surface);
    const name = { stone: 'impacto-muro', wood: 'impacto-madera', metal: 'impacto-metal', body: 'impacto-personaje' }[surface];
    sounds.at(name, point, 0.5, 35);
  }
}

function thud(place: Point): void {
  const distance = camera.position.distanceTo(new THREE.Vector3(...place));
  shaken = Math.max(shaken, 1 - distance / 26);
}

function burst(event: Extract<MatchEvent, { type: 'burst' }>): void {
  const { position } = event.projectile;
  blasts.burst(event.projectile);
  sounds.at('pinata', position, 1.5, 110);
  sounds.at('confeti', position, 0.7, 35, 0.12);
  thud(position);
}

function report({ news, team, fighter }: Extract<MatchEvent, { type: 'news' }>): void {
  const { player, objective } = match!;
  if (news === 'moved') {
    board.now(`The hotspot moved: ${(objective as HotspotObjective).zone.name}`, 2.6);
    sounds.play('inicio', 0.6);
    return;
  }
  if (news === 'seized') {
    board.now(team === player.team ? 'Your team has the zone' : 'They have the zone', 1.8);
    sounds.play(team === player.team ? 'regreso' : 'aliado', 0.8);
    return;
  }
  const own = team === player.team;
  const me = fighter === player;
  const name = fighter ? nameOf(fighter) : '';
  const texts: Record<FlagNews, string> = {
    taken: own ? `${name} took your flag. Recover it` : me ? 'You have the flag. Take it to your base' : `${name} has their flag`,
    dropped: own ? 'Your flag is on the ground. Take it home' : 'Their flag is on the ground',
    planted: own ? 'They have your flag. Take it back' : `Hold their flag for ${CAPTURE.hold / 60} minutes`,
    rescued: own ? (me ? 'You have your flag. Take it home' : `${name} is bringing your flag home`) : `${name} took their flag back. Stop them`,
    recovered: own ? (me ? 'You recovered your flag' : `${name} recovered your flag`) : 'They recovered their flag',
    returned: own ? 'Your flag is back at your base' : 'Their flag is back at their base',
  };
  board.now(texts[news], 2.6);
  const good = own === (news === 'recovered' || news === 'rescued' || news === 'returned' || news === 'dropped');
  sounds.play(good ? 'regreso' : 'aliado', 0.8);
}

function showMarks(): void {
  const { objective, player } = match!;
  const kept = new Set<string>();
  if (objective && match!.phase !== 'over') {
    const spot = new THREE.Vector3();
    const width = window.innerWidth / 2;
    const height = window.innerHeight / 2;
    for (const mark of objective.marks(player)) {
      const [x, y, z] = mark.point;
      spot.set(x, y + 3.1, z);
      const distance = Math.hypot(x - player.body.x, z - player.body.z);
      const behind = spot.clone().applyMatrix4(camera.matrixWorldInverse).z > 0;
      spot.project(camera);
      let sx = spot.x * (behind ? -1 : 1);
      let sy = behind ? -1 : -spot.y;
      const excess = Math.max(Math.abs(sx) / 0.92, Math.abs(sy) / 0.72, behind ? 1 : 0);
      if (excess > 1) [sx, sy] = [sx / excess, sy / excess];
      kept.add(mark.id);
      board.pin(mark, { x: width * (1 + sx), y: height * (1 + sy) }, distance);
    }
  }
  board.unpin(kept);
}

function react(event: MatchEvent): void {
  const { player } = match!;
  switch (event.type) {
    case 'start':
      sounds.play('inicio');
      board.now(MODES[match!.objective?.name ?? 'combate'].cry, 1.4);
      break;
    case 'shot': {
      shot(event);
      const { body } = event.shooter;
      if (Math.hypot(body.x - player.body.x, body.z - player.body.z) < COMBAT_REACH) lastCombat = clock;
      break;
    }
    case 'hurt':
      if (event.victim === player) {
        board.ring.hit(controls.yaw - event.angle, event.damage);
        sounds.play('impacto-personaje', 0.7);
        if (player.blastAge < 0.1) {
          deaf = DEAF;
          shaken = 1.3;
          sounds.play('zumbido', 0.35);
        }
      }
      if (event.shooter === player && event.victim !== player && !event.down) {
        board.aim.hit(event.head ? 'head' : 'body');
        sounds.play('acierto', 0.6);
      }
      if (!event.down) sounds.hurt(event.victim);
      break;
    case 'down': {
      const { victim, shooter, weapon } = event;
      sounds.stopHandling(victim);
      sounds.death(victim);
      board.down(shooter, victim, (weapon === 'pinata' ? PINATA : WEAPONS[weapon]).label);
      if (shooter === player && victim !== player) {
        board.aim.hit('down');
        sounds.play('baja', 0.8);
      }
      if (victim === player) {
        killer = shooter === player ? `your own ${PINATA.label}` : nameOf(shooter);
        controls.release();
      } else if (victim.team === player.team) sounds.play('aliado', 0.6);
      break;
    }
    case 'respawn': {
      const { fighter } = event;
      const { x, y, z } = fighter.body;
      if (fighter !== player) {
        sounds.at('regreso', [x, y + 1, z], 0.5, 30);
        break;
      }
      controls.face(player.look.yaw);
      shoulder.cut();
      sounds.play('regreso');
      if (match!.objective) break;
      board.now(livesLeft(player.lives), 2.5);
      if (player.lives === 1) sounds.play('ultima', 0.9, 0.6);
      break;
    }
    case 'throw':
      blasts.thrown(event.projectile, figures);
      sounds.at('lanzar', event.projectile.position, 0.8, 25);
      break;
    case 'bounce':
      sounds.at('rebote', event.projectile.position, Math.min(0.9, event.speed / 9), 30);
      break;
    case 'beep':
      sounds.at('mecha', event.projectile.position, 0.55, 28);
      break;
    case 'burst':
      burst(event);
      break;
    case 'news':
      report(event);
      break;
    case 'lastStand':
      if (match!.size === 1) break;
      sounds.play('ultima', 0.8);
      if (event.fighter.team === player.team) {
        board.notice(event.fighter === player ? 'You are the last one standing' : `Only ${nameOf(event.fighter)} is left`);
      }
      break;
    case 'reveal':
      if (event.fighter.team !== player.team) board.notice(`Last rival: ${zoneOf(event.fighter)}`, 4);
      break;
    case 'over':
      board.now(event.winner === null ? 'Draw' : event.winner === player.team ? 'Victory' : 'Defeat', RESULTS_WAIT);
      sounds.heartbeat(false);
      sounds.muffled(false);
      sounds.music(event.winner === player.team ? 'victoria' : 'derrota');
      if (event.winner) for (const [{ team }, figure] of figures) figure.finish(team === event.winner);
      break;
    case 'reload':
    case 'swap':
      sounds.handling(event.fighter, HANDLING[event.type](event.fighter));
      break;
    case 'reloadCancel':
      sounds.stopHandling(event.fighter);
      break;
    case 'toss':
      sounds.stopHandling(event.fighter);
      break;
    default: {
      const { x, y, z } = event.fighter.body;
      const name = { jump: 'salto', land: 'caida', dodge: 'esquive-lateral', empty: 'gatillo' }[event.type];
      sounds.at(name, [x, y + (event.type === 'empty' ? 1.3 : 0.1), z], 0.7, 18);
    }
  }
}

const scoped = () => {
  const player = match?.player;
  return Boolean(player?.alive && player.weapon.scope && player.aim > SCOPED);
};

function watch(step: number): void {
  const { player } = match!;
  const others = match!.team(player.team).filter((fighter) => fighter.alive && fighter !== player);
  if (!others.length) {
    watched = null;
    return;
  }
  const at = watched ? others.indexOf(watched) : -1;
  if (at >= 0 && !step) return;
  shoulder.cut();
  watched = others[(at + step + others.length) % others.length] ?? others[0];
  Object.assign(watchLook, { yaw: watched.look.yaw, pitch: watched.look.pitch });
}

// Hides a teammate who gets between the camera and the character.
function clearView(subject: Fighter | null): void {
  const { x, z } = camera.position;
  const yaw = camera.rotation.y;
  for (const [fighter, figure] of figures) {
    if (fighter === subject || !fighter.alive || fighter.team !== match!.player.team) continue;
    const { root } = figure;
    if (Math.abs(root.position.y + 1 - camera.position.y) > 1.5) continue;
    const dx = root.position.x - x;
    const dz = root.position.z - z;
    const ahead = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
    const side = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    if (ahead > -0.4 && ahead < 1.1 && Math.abs(side) < 0.6) root.visible = false;
  }
}

function placeCamera(seconds: number): void {
  const { player } = match!;
  const figure = figures.get(player)!;
  let goal = LENS;
  if (player.alive) {
    const { scope } = player.weapon;
    const yaw = controls.yaw + player.kick.yaw;
    const pitch = THREE.MathUtils.clamp(controls.pitch + player.kick.pitch, -TILT, TILT);
    const stance = shoulder.stance(player.sprinting, player.aim, VIEW.aim, seconds);
    shoulder.look(figure.root.position, yaw, pitch, player.crouched, seconds);
    if (scope && scoped()) {
      camera.position.copy(shoulder.eye);
      lens = goal = scope.lens;
      figure.root.visible = false;
    } else {
      if (shoulder.follow(stance, seconds)) figure.root.visible = false;
      goal = stance.lens;
      if (lens < 40) lens = goal;
    }
    // The shot uses this same camera, so it lands where the crosshair is.
    const way = camera.getWorldDirection(new THREE.Vector3());
    match!.aimFrom = { origin: camera.position.toArray() as Point, direction: way.toArray() as Point, drawn: { step: match!.steps, share: rest / TICK } };
  } else {
    const falling = player.dead! < FALL_VIEW;
    watch(0);
    if (falling || !watched) {
      shoulder.look(figure.root.position, controls.yaw, Math.min(controls.pitch, -0.25), true, seconds);
      shoulder.follow(VIEW.fall, seconds);
    } else {
      const share = 1 - Math.exp(-7 * seconds);
      const { yaw, pitch } = watched.look;
      watchLook.yaw += Math.atan2(Math.sin(yaw - watchLook.yaw), Math.cos(yaw - watchLook.yaw)) * share;
      watchLook.pitch += (pitch - watchLook.pitch) * share;
      const seen = figures.get(watched)!;
      shoulder.look(seen.root.position, watchLook.yaw, watchLook.pitch - 0.08, watched.crouched, seconds);
      if (shoulder.follow(VIEW.watch, seconds)) seen.root.visible = false;
    }
  }
  clearView(player.alive ? player : watched);
  lens = THREE.MathUtils.damp(lens, goal, 18, seconds);
  if (Math.abs(camera.fov - lens) > 0.01) {
    camera.fov = lens;
    camera.updateProjectionMatrix();
  }
}

function shake(seconds: number): void {
  shaken = Math.max(0, shaken - seconds / SHAKE);
  if (!shaken || calm.matches) return;
  const force = shaken ** 2 * 0.045;
  camera.rotation.x += Math.sin(clock * 71) * force;
  camera.rotation.y += Math.sin(clock * 59 + 1) * force * 0.7;
  camera.rotation.z += Math.sin(clock * 47 + 2) * force * 0.6;
}

function dangers(): void {
  const { player, projectiles } = match!;
  let nearest: { angle: number; distance: number } | null = null;
  for (const { position, owner, age } of projectiles) {
    if ((owner === player && age < OWN_DANGER) || (owner.team === player.team && owner !== player)) continue;
    const dx = position[0] - player.body.x;
    const dz = position[2] - player.body.z;
    const distance = Math.hypot(dx, position[1] - player.body.y, dz);
    if (distance > DANGER_REACH || (nearest && distance > nearest.distance)) continue;
    nearest = { angle: controls.yaw - Math.atan2(-dx, -dz), distance };
  }
  board.danger(player.alive ? nearest : null, BLAST.reach);
}

function showNames(): void {
  const { player } = match!;
  const spot = new THREE.Vector3();
  for (const fighter of board.labelled) {
    const { x, y, z } = figures.get(fighter)!.root.position;
    spot.set(x, y + fighter.height + 0.28, z);
    const far = spot.distanceTo(camera.position) > NAMES_REACH;
    spot.project(camera);
    const hidden = !fighter.alive || far || spot.z > 1 || Math.abs(spot.x) > 1 || Math.abs(spot.y) > 1 || match!.phase === 'over';
    board.label(fighter, hidden || (fighter === watched && !player.alive) ? null : {
      x: ((spot.x + 1) / 2) * window.innerWidth,
      y: ((1 - spot.y) / 2) * window.innerHeight,
    });
  }
}

// Is something nearby blocking the barrel even though the crosshair is clear?
function covered(): boolean {
  const { player, aimFrom } = match!;
  if (!player.alive || !aimFrom || player.sprinting) return false;
  const { origin, direction, drawn } = aimFrom;
  const skip = Math.max(0, player.eye.reduce((sum, value, i) => sum + (value - origin[i]) * direction[i], 0)) + 0.3;
  const from = origin.map((value, i) => value + direction[i] * skip) as Point;
  const goal = match!.trace(player, from, direction, 80, undefined, drawn);
  const muzzle = match!.origin(player);
  const reach = Math.hypot(...goal.point.map((value, i) => value - muzzle[i]));
  const way = goal.point.map((value, i) => (value - muzzle[i]) / reach) as Point;
  return reach > 1 && match!.trace(player, muzzle, way, reach, undefined, drawn).distance < reach - 0.6;
}

// The mouse can move a lot between two frames. A click shoots where it pointed at that moment, at what the player was seeing.
function aimClick({ yaw, pitch }: Sight): void {
  const { player, aimFrom } = match!;
  if (!aimFrom) return;
  const tilt = THREE.MathUtils.clamp(pitch + player.kick.pitch, -TILT, TILT);
  const { origin, way } = shoulder.turned(yaw + player.kick.yaw, tilt, scoped());
  match!.aimFrom = { ...aimFrom, origin: origin.toArray() as Point, direction: way.toArray() as Point };
}

function advance(): void {
  const { player } = match!;
  clock += TICK;
  if (player.alive) {
    player.intent = controls.read(player);
    Object.assign(player.look, { yaw: controls.yaw, pitch: controls.pitch });
    if (controls.clicked) aimClick(controls.clicked);
  } else if (player.dead! > FALL_VIEW) watch(controls.readSwitch());
  match!.step();
  const { events } = match!;
  match!.events = [];
  for (const event of events) react(event);
}

function tellTime(): void {
  const { player, phase, time } = match!;
  const left = phase === 'countdown' ? Math.ceil(-time) : player.alive || !player.lives ? Infinity : board.left(match!, player);
  if (left < counted && left > 0) {
    if (phase === 'countdown') board.now(String(left), 0.9);
    if (left <= 5) sounds.play('pulso', 0.6);
  }
  counted = left;
}

function mood(): void {
  const { player, phase } = match!;
  if (phase === 'over') return;
  const waiting = !player.alive && player.dead! > FALL_VIEW;
  sounds.muffled(waiting || deaf > 0);
  sounds.heartbeat(player.alive && player.health < RULES.lowHealth);
  if (waiting && player.lives > 0) {
    sounds.music('espera');
    return;
  }
  const rivalSeen = match!.fighters.some(
    (other) =>
      other.team !== player.team && other.alive &&
      Math.hypot(other.body.x - player.body.x, other.body.z - player.body.z) < COMBAT_REACH && solids.clear(player.eye, other.head),
  );
  if (rivalSeen) lastCombat = clock;
  if (clock - lastCombat < CALM) sounds.music('combate');
  else if (clock > 9) sounds.music('exploracion');
}

let rest = 0;

function frame(seconds: number): void {
  if (!match) return;
  if (running) {
    controls.zoom = lens / LENS;
    rest = Math.min(rest + seconds, TICK * 5);
    for (; rest >= TICK - 1e-6; rest -= TICK) advance();
    rest = Math.max(0, rest);
    const reach = QUALITY[quality].near * (scoped() ? 3 : 1);
    for (const [fighter, figure] of figures) {
      figure.update(seconds, rest / TICK);
      const distance = figure.root.position.distanceTo(camera.position);
      figure.detail(distance < reach, distance < reach / 3);
      if (fighter.alive || fighter.dead! < 1) sounds.walk(fighter);
    }
    placeCamera(seconds);
    deaf = Math.max(0, deaf - seconds);
    props.update(match.objective, figures, camera.position, seconds);
    blasts.aim(match.player);
    blasts.update(match.projectiles, seconds, rest / TICK, camera.position);
    dangers();
    shake(seconds);
    for (const flash of flashes) flash.update(seconds);
    particles.update(seconds, renderer.domElement.height);
    sounds.listen(camera);
    if ((looked += seconds) > 0.12) {
      looked = 0;
      mood();
      board.covered(covered());
    }
    tellTime();
    board.scope(scoped());
    board.update(match, seconds);
    board.waiting(match, (match.player.dead ?? 0) < FALL_VIEW, watched, killer);
    showNames();
    showMarks();
    board.goal(match);
    plan.open = controls.plan;
    plan.update(match.player, match.team(match.player.team), match.objective?.marks(match.player) ?? []);
    const score = get('score');
    if (score.hidden === controls.score) score.hidden = !controls.score;
    if (controls.score) score.replaceChildren(board.table(match));
    if (match.phase === 'over' && (overFor += seconds) > RESULTS_WAIT) results();
  }
  world.update(camera.position, scoped() ? 3 : 1, seconds);
}

function panel(kicker: string, title: string, text: string, button: string, help: boolean): void {
  get('kicker').textContent = kicker;
  get('title').textContent = title;
  get('text').textContent = text;
  get('go').textContent = button;
  get('go').hidden = false;
  get('help').hidden = !help;
  get('panel').hidden = false;
  get('go').focus({ preventScroll: true });
  get('panel').scrollTop = 0;
}

function pause(): void {
  if (!running) return;
  running = false;
  controls.stop();
  sounds.pause();
  get('results').hidden = get('score').hidden = true;
  panel('MATCH PAUSED', 'Paused', '', 'Resume', true);
}

function results(): void {
  const { winner, player, time } = match!;
  running = false;
  controls.stop();
  const minutes = `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
  const title = winner === null ? 'Draw' : winner === player.team ? 'Victory' : 'Defeat';
  const text = winner === null ? (match!.objective ? 'Nobody held on longer.' : 'The last two went down at the same time.') : `${TEAMS[winner].label} won in ${minutes}.`;
  choice.played++;
  saveChoice(choice);
  get('results').replaceChildren(board.table(match!));
  get('results').hidden = false;
  get('hud').hidden = get('score').hidden = true;
  match = null;
  panel('MATCH OVER', title, text, 'Play again', false);
}

get('go').addEventListener('click', () => {
  if (!match) begin();
  get('panel').hidden = true;
  running = true;
  rest = 0;
  sounds.resume();
  controls.start();
  enterFullscreen();
});
controls.onPause = pause;
controls.onRelease = () => match?.player.lower();

function resize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY[quality].ratio));
  renderer.setSize(window.innerWidth, window.innerHeight);
  view.resize();
}
window.addEventListener('resize', resize);
resize();

async function load(): Promise<void> {
  const progress = get<HTMLProgressElement>('progress');
  const names = Object.keys(CHARACTERS) as CharacterName[];
  progress.max = World.fileCount(map) + Armory.files + Soundscape.files + 1 + Kit.files(names).length;
  const done = () => {
    progress.value++;
  };
  const loader = new ModelLoader(QUALITY[quality].detail);
  const skins = new ModelLoader(QUALITY[quality].skin);
  const [data, models] = await Promise.all([
    fetch(routesUrl).then((response) => response.arrayBuffer()),
    Kit.load(skins, names, done),
    armory.load(loader, done),
    world.load(loader, done),
    sounds.load(done),
    blasts.load(loader, done),
  ]);
  kits = models;
  const saved = Routes.decode(data);
  if (import.meta.env.DEV && saved.signature !== mapSignature(solidBoxes)) {
    console.warn('The map changed. Run node scripts/generate-routes.mjs so the bots know it.');
  }
  routes = saved.routes;
  camera.position.set(96, 9, 118);
  camera.lookAt(89, 8, 20);
  world.update(camera.position);
  await renderer.compileAsync(scene, camera);
  view.ready();
  progress.hidden = true;
  const { team, character, difficulty, weapons, size, lives } = choice;
  const count = lives === 1 ? 'one life' : `${lives} lives`;
  const rules = choice.mode === 'combate' ? `${size === 1 ? 'You both have' : 'Everyone has'} ${count}.` : MODES[choice.mode].brief;
  const pair = weapons.map((name) => WEAPONS[name].label).join(' and ');
  panel(kicker, 'Zócalo', `You play as ${CHARACTERS[character].label} for ${TEAMS[team].label} with ${pair}. Difficulty: ${SKILLS[difficulty].label.toLowerCase()}. ${rules}`, 'Start', true);
  automatic = true;
  document.body.dataset.ready = 'true';
}

const timer = new THREE.Timer();
// Does not draw while loading: that way loading takes less time.
let automatic = false;
renderer.setAnimationLoop((time) => {
  timer.update(time);
  if (!automatic) return;
  frame(Math.min(timer.getDelta(), 0.1));
  view.draw(camera);
});

load().catch((error) => {
  console.error(error);
  get('text').textContent = 'The match could not be loaded. Reload the page to try again.';
});

// The tests advance the game by hand, without depending on the speed of the computer.
if (new URLSearchParams(location.search).has('test') || new URLSearchParams(location.search).has('prueba')) {
  Object.assign(window, {
    prueba: {
      get match() {
        return match;
      },
      camera,
      controls,
      renderer,
      sounds,
      board,
      figures: () => figures,
      manual: () => (automatic = false),
      frame,
      draw: () => view.draw(camera),
    },
  });
}
