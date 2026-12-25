import * as THREE from 'three';
import './partida.css';
import { SHOTS } from '../efectos/estilos';
import { MuzzleFlash } from '../efectos/fogonazo';
import { Particles, type Surface } from '../efectos/particulas';
import { readChoice, readSettings, saveChoice } from '../menu/settings';
import { QUALITY, ModelLoader, World, createRenderer, type Quality } from '../mundo';
import { MAP_SIZE, ZONES, buildMap } from '../zocalo';
import { Armory } from './armas';
import type { Fighter } from './combatiente';
import { CROUCH_DROP, RULES, SWAP, TEAMS, WEAPONS } from './datos';
import { Controls } from './entrada';
import { Figure, Kit } from './figura';
import { Match, TICK, type MatchEvent } from './partida';
import { Plan } from './plano';
import { Routes, mapSignature } from './rutas';
import routesUrl from './rutas.bin?url';
import { Solids, type Point } from './solidos';
import { Soundscape } from './sonido';
import { Board, livesLeft } from './tablero';

const EYE_HEIGHT = 1.65;
const SHOULDER = 0.6;
const DISTANCE = 3.6;
const LENS = 70;
const WALL = 0.25;
const FALL_VIEW = 2.9;
const RESULTS_WAIT = 3.2;
const COMBAT_REACH = 30;
const CALM = 8;
const NAMES_REACH = 70;
const SPARKS_REACH = 60;
const SCOPED = 0.92;

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const settings = readSettings();
const choice = readChoice();
const quality = settings.quality as Quality;
get('layout').textContent = settings.layout;

const map = buildMap();
const solidBoxes = map.boxes.filter((box) => box.solid);
const solids = new Solids(solidBoxes, MAP_SIZE.width, MAP_SIZE.depth);
const world = new World(map, quality);
const { scene } = world;
const renderer = createRenderer(quality);
get('view').append(renderer.domElement);
const camera = new THREE.PerspectiveCamera(LENS, 1, 0.05, 400);
const controls = new Controls(renderer.domElement, settings);
const board = new Board();
const plan = new Plan(solidBoxes);
const sounds = new Soundscape(settings.volume / 100, settings.effects / 100);
const armory = new Armory();
const particles = new Particles();
const flashes = Array.from({ length: 6 }, (_, i) => new MuzzleFlash(particles, i === 0));
scene.add(particles.root, ...flashes.map(({ root }) => root));

let routes: Routes;
let kits: Record<'luz' | 'patron', Kit>;
let match: Match | null = null;
let figures = new Map<Fighter, Figure>();
let watched: Fighter | null = null;
let killer = '';
let running = false;
let clock = 0;
let lastCombat = -Infinity;
let overFor = 0;
let crouchView = 0;
let lens = LENS;
let counted = 0;
let looked = 0;
const eye = new THREE.Vector3();
const watchLook = { yaw: 0, pitch: 0 };

function begin(): void {
  for (const { root } of figures.values()) root.removeFromParent();
  match = new Match(solids, routes, {
    team: choice.team,
    weapons: choice.weapons,
    difficulty: choice.difficulty,
    south: choice.played % 2 === 1,
    human: true,
  });
  figures = new Map(match.fighters.map((fighter) => [fighter, new Figure(kits[fighter.character], armory, fighter)]));
  for (const { root } of figures.values()) scene.add(root);
  watched = null;
  killer = '';
  clock = overFor = 0;
  lastCombat = -Infinity;
  counted = RULES.countdown + 1;
  controls.face(match.player.look.yaw);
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
  return `${place?.name ?? 'Calle'}${body.y > 3.5 ? ', arriba' : ''}`;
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
  const first = new THREE.Vector3(...impacts[0].point);
  const way = first.sub(from).normalize();
  if (!(own && scoped())) (flashes.find(({ busy }, i) => !busy && (i > 0 || own)) ?? flashes[own ? 0 : 1]).fire(style, from, way);
  sounds.shot(weapon, event.muzzle, own);
  if (own) board.aim.kick(kick);
  const heard = new Set<string>();
  for (const { point, normal, surface } of impacts) {
    const end = new THREE.Vector3(...point);
    particles.beam(from, end, style.color, beam.width * (own ? 1 : 1.6), beam.life);
    if (!surface || !near) continue;
    const ground = solids.ray(point[0], point[1] + 0.05, point[2], 0, -1, 0, 30);
    particles.impact(surface as Surface, end, new THREE.Vector3(...normal), style.color, point[1] - ground.distance, impacts.length > 1 ? 0.35 : 1);
    if (heard.has(surface)) continue;
    heard.add(surface);
    const name = { stone: 'impacto-muro', wood: 'impacto-madera', metal: 'impacto-metal', body: 'impacto-personaje' }[surface];
    sounds.at(name, point, 0.5, 35);
  }
}

function react(event: MatchEvent): void {
  const { player } = match!;
  switch (event.type) {
    case 'start':
      sounds.play('inicio');
      board.now('¡A pelear!', 1.4);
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
      }
      if (event.shooter === player && !event.down) {
        board.aim.hit(event.head ? 'head' : 'body');
        sounds.play('acierto', 0.6);
      }
      if (!event.down) sounds.hurt(event.victim);
      break;
    case 'down': {
      const { victim, shooter, weapon } = event;
      const { x, y, z } = victim.body;
      sounds.stopHandling(victim);
      sounds.at('muerte', [x, y + 1, z], 0.9, 45);
      board.down(shooter, victim, WEAPONS[weapon].label);
      if (shooter === player) {
        board.aim.hit('down');
        sounds.play('baja', 0.8);
      }
      if (victim === player) {
        killer = shooter.name;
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
      sounds.play('regreso');
      board.now(livesLeft(player.lives), 2.5);
      if (player.lives === 1) sounds.play('ultima', 0.9, 0.6);
      break;
    }
    case 'lastStand':
      sounds.play('ultima', 0.8);
      if (event.fighter.team === player.team) {
        board.notice(event.fighter === player ? 'Solo quedas tú' : `Solo queda ${event.fighter.name}`);
      }
      break;
    case 'reveal':
      if (event.fighter.team !== player.team) board.notice(`Último rival: ${zoneOf(event.fighter)}`, 4);
      break;
    case 'over':
      board.now(event.winner === null ? 'Empate' : event.winner === player.team ? 'Victoria' : 'Derrota', RESULTS_WAIT);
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
    default: {
      const { x, y, z } = event.fighter.body;
      const name = { jump: 'salto', land: 'caida', dodge: 'esquive-lateral', empty: 'gatillo' }[event.type];
      sounds.at(name, [x, y + (event.type === 'empty' ? 1.3 : 0.1), z], 0.7, 18);
    }
  }
}

const scoped = () => {
  const player = match?.player;
  return Boolean(player?.alive && player.weapon.zoom.scope && player.aim > SCOPED);
};

const reachOf = (from: THREE.Vector3, way: THREE.Vector3, limit: number) =>
  Math.max(0, solids.ray(from.x, from.y, from.z, way.x, way.y, way.z, limit + WALL).distance - WALL);

// Pone la cámara detrás del hombro y la acerca si hay un muro.
function follow(place: THREE.Vector3, yaw: number, pitch: number, height: number, distance: number, shoulder = SHOULDER): number {
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  eye.set(place.x, place.y + height, place.z);
  const side = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  eye.addScaledVector(side, reachOf(eye, side, shoulder));
  const back = camera.getWorldDirection(new THREE.Vector3()).negate();
  const free = reachOf(eye, back, distance);
  camera.position.copy(eye).addScaledVector(back, free);
  return free;
}

function watch(step: number): void {
  const { player } = match!;
  const others = match!.team(player.team).filter((fighter) => fighter.alive && fighter !== player);
  if (!others.length) {
    watched = null;
    return;
  }
  const at = watched ? others.indexOf(watched) : -1;
  if (at >= 0 && !step) return;
  watched = others[(at + step + others.length) % others.length] ?? others[0];
  Object.assign(watchLook, { yaw: watched.look.yaw, pitch: watched.look.pitch });
}

function placeCamera(seconds: number): void {
  const { player } = match!;
  const figure = figures.get(player)!;
  let goal = LENS;
  if (player.alive) {
    crouchView = THREE.MathUtils.damp(crouchView, player.crouched ? CROUCH_DROP : 0, 14, seconds);
    const { zoom } = player.weapon;
    const share = player.aim * player.aim * (3 - 2 * player.aim);
    const yaw = controls.yaw + player.kick.yaw;
    const pitch = THREE.MathUtils.clamp(controls.pitch + player.kick.pitch, -1.45, 1.45);
    const height = EYE_HEIGHT - crouchView;
    if (scoped()) {
      camera.rotation.set(pitch, yaw, 0, 'YXZ');
      camera.position.set(figure.root.position.x, figure.root.position.y + height, figure.root.position.z);
      lens = goal = zoom.lens;
      figure.root.visible = false;
    } else {
      const free = follow(figure.root.position, yaw, pitch, height, DISTANCE + (zoom.distance - DISTANCE) * share);
      goal = LENS + ((zoom.scope ? 50 : zoom.lens) - LENS) * share;
      if (lens < 40) lens = goal;
      if (free < 0.7) figure.root.visible = false;
    }
    // El tiro usa esta misma cámara, así pega donde está la mira.
    const way = camera.getWorldDirection(new THREE.Vector3());
    match!.aimFrom = { origin: camera.position.toArray() as Point, direction: way.toArray() as Point };
  } else {
    const falling = player.dead! < FALL_VIEW;
    watch(0);
    if (falling || !watched) follow(figure.root.position, controls.yaw, Math.min(controls.pitch, -0.25), 1.2, 4.2, 0);
    else {
      const share = 1 - Math.exp(-7 * seconds);
      const { yaw, pitch } = watched.look;
      watchLook.yaw += Math.atan2(Math.sin(yaw - watchLook.yaw), Math.cos(yaw - watchLook.yaw)) * share;
      watchLook.pitch += (pitch - watchLook.pitch) * share;
      follow(figures.get(watched)!.root.position, watchLook.yaw, watchLook.pitch - 0.08, EYE_HEIGHT, DISTANCE);
    }
  }
  lens = THREE.MathUtils.damp(lens, goal, 18, seconds);
  if (Math.abs(camera.fov - lens) > 0.01) {
    camera.fov = lens;
    camera.updateProjectionMatrix();
  }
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

// ¿Algo cercano tapa el cañón aunque la mira esté libre?
function covered(): boolean {
  const { player, aimFrom } = match!;
  if (!player.alive || !aimFrom || player.sprinting) return false;
  const { origin, direction } = aimFrom;
  const skip = Math.max(0, player.eye.reduce((sum, value, i) => sum + (value - origin[i]) * direction[i], 0)) + 0.3;
  const from = origin.map((value, i) => value + direction[i] * skip) as Point;
  const goal = match!.trace(player, from, direction, 80);
  const { muzzle } = player;
  const reach = Math.hypot(...goal.point.map((value, i) => value - muzzle[i]));
  const way = goal.point.map((value, i) => (value - muzzle[i]) / reach) as Point;
  return reach > 1 && match!.trace(player, muzzle, way, reach).distance < reach - 0.6;
}

function advance(): void {
  const { player } = match!;
  clock += TICK;
  if (player.alive) {
    player.intent = controls.read(player);
    Object.assign(player.look, { yaw: controls.yaw, pitch: controls.pitch });
  } else if (player.dead! > FALL_VIEW) watch(controls.readSwitch());
  match!.step();
  const { events } = match!;
  match!.events = [];
  for (const event of events) react(event);
}

function tellTime(): void {
  const { player, phase, time } = match!;
  const left = phase === 'countdown' ? Math.ceil(-time) : player.alive || !player.lives ? Infinity : board.left(player);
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
  sounds.muffled(waiting);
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
    plan.open = controls.plan;
    plan.update(match.player, match.team(match.player.team));
    const score = get('score');
    if (score.hidden === controls.score) score.hidden = !controls.score;
    if (controls.score) score.replaceChildren(board.table(match));
    if (match.phase === 'over' && (overFor += seconds) > RESULTS_WAIT) results();
  }
  world.update(camera.position, scoped() ? 3 : 1);
}

function panel(kicker: string, title: string, text: string, button: string, help: boolean): void {
  get('kicker').textContent = kicker;
  get('title').textContent = title;
  get('text').textContent = text;
  get('go').textContent = button;
  get('go').hidden = false;
  get('help').hidden = !help;
  get('panel').hidden = false;
  get('go').focus();
}

function pause(): void {
  if (!running) return;
  running = false;
  controls.stop();
  sounds.pause();
  get('results').hidden = get('score').hidden = true;
  panel('PARTIDA EN PAUSA', 'Pausa', '', 'Continuar', true);
}

function results(): void {
  const { winner, player, time } = match!;
  running = false;
  controls.stop();
  document.exitPointerLock?.();
  const minutes = `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;
  const title = winner === null ? 'Empate' : winner === player.team ? 'Victoria' : 'Derrota';
  const text = winner === null ? 'Cayeron los dos últimos a la vez.' : `Ganó ${TEAMS[winner].label} en ${minutes}.`;
  choice.played++;
  saveChoice(choice);
  get('results').replaceChildren(board.table(match!));
  get('results').hidden = false;
  get('hud').hidden = get('score').hidden = true;
  match = null;
  panel('FIN DE LA PARTIDA', title, text, 'Jugar otra vez', false);
}

get('go').addEventListener('click', () => {
  if (!match) begin();
  get('panel').hidden = true;
  running = true;
  rest = 0;
  sounds.resume();
  controls.start();
});
controls.onPause = pause;

function resize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY[quality].ratio));
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();

async function load(): Promise<void> {
  const progress = get<HTMLProgressElement>('progress');
  progress.max = World.fileCount(map) + Armory.files + Soundscape.files + 2;
  const done = () => {
    progress.value++;
  };
  const loader = new ModelLoader(QUALITY[quality].detail);
  const skins = new ModelLoader(QUALITY[quality].skin);
  const [data, luz, patron] = await Promise.all([
    fetch(routesUrl).then((response) => response.arrayBuffer()),
    Kit.load(skins, 'luz', done),
    Kit.load(skins, 'patron', done),
    armory.load(loader, done),
    world.load(loader, done),
    sounds.load(done),
  ]);
  kits = { luz, patron };
  const saved = Routes.decode(data);
  if (import.meta.env.DEV && saved.signature !== mapSignature(solidBoxes)) {
    console.warn('El mapa cambió. Corre node scripts/rutas.mjs para que los bots lo conozcan.');
  }
  routes = saved.routes;
  camera.position.set(96, 9, 118);
  camera.lookAt(89, 8, 20);
  world.update(camera.position);
  await renderer.compileAsync(scene, camera);
  progress.hidden = true;
  const { team, difficulty, weapons } = choice;
  const pair = weapons.map((name) => WEAPONS[name].label).join(' y ');
  panel('PARTIDA 4 CONTRA 4', 'Zócalo', `Juegas con ${TEAMS[team].label}, con ${pair}. Dificultad ${difficulty.toLowerCase()}. Cada persona tiene dos vidas.`, 'Comenzar', true);
  automatic = true;
  document.body.dataset.ready = 'true';
}

const timer = new THREE.Timer();
// No dibuja mientras carga: así la carga tarda menos.
let automatic = false;
renderer.setAnimationLoop((time) => {
  timer.update(time);
  if (!automatic) return;
  frame(Math.min(timer.getDelta(), 0.1));
  renderer.render(scene, camera);
});

load().catch((error) => {
  console.error(error);
  get('text').textContent = 'No se pudo cargar la partida. Recarga la página para intentarlo otra vez.';
});

// Las pruebas avanzan el juego a mano, sin depender de la velocidad del equipo.
if (new URLSearchParams(location.search).has('prueba')) {
  Object.assign(window, {
    prueba: {
      get match() {
        return match;
      },
      camera,
      controls,
      renderer,
      figures: () => figures,
      manual: () => (automatic = false),
      frame,
      draw: () => renderer.render(scene, camera),
    },
  });
}
