import * as THREE from 'three';
import './style.css';
import type { Box } from './geometry';
import { buildGraybox } from './graybox';
import { readChoice, readSettings } from './menu/settings';
import { ModelLoader } from './mundo';
import { holdKeys, keysAre } from './pantalla';
import { Armory } from './partida/armas';
import { ShoulderCamera } from './partida/camara';
import { Fighter } from './partida/combatiente';
import { TEAMS, VIEW } from './partida/datos';
import { Controls } from './partida/entrada';
import { Figure, Kit } from './partida/figura';
import { TICK } from './partida/partida';
import { Solids } from './partida/solidos';

// A small yard to try the movement, with the same fighter, camera and controls as the match.
const SIZE = 44;
const START = { x: 22, z: 30 };
const DEGREES = Math.PI / 180;

const box = (x: number, z: number, width: number, height: number, depth: number, yaw = 0, color = 0x5d6b86, y = height / 2): Box =>
  ({ x, y, z, width, height, depth, yaw: yaw * DEGREES, shade: 0.5, color, solid: true, roof: false, outlined: true }) as Box;

const boxes: Box[] = [
  box(22, 22, SIZE, 1, SIZE, 0, 0x39435a, -0.5),
  box(22, 0.25, SIZE, 4, 0.5),
  box(22, SIZE - 0.25, SIZE, 4, 0.5),
  box(0.25, 22, 0.5, 4, SIZE),
  box(SIZE - 0.25, 22, 0.5, 4, SIZE),
  // A straight wall, with a door 1.2 m wide.
  box(16.7, 16, 9.4, 3.2, 0.4),
  box(27.3, 16, 9.4, 3.2, 0.4),
  // Walls at an angle.
  box(8, 26, 8, 3.2, 0.4, 30),
  box(36, 26, 8, 3.2, 0.4, -50),
  // Columns, an inner corner, crates to jump on and a low roof to crouch under.
  box(17, 23, 0.7, 3.2, 0.7),
  box(27, 23, 0.7, 3.2, 0.7),
  box(8, 9, 6, 3.2, 0.4),
  box(5.2, 12, 0.4, 3.2, 6),
  box(33, 9, 1.2, 0.9, 1.2, 0, 0x8a6a45),
  box(35.4, 8.4, 1.2, 0.9, 1.2, 20, 0x8a6a45),
  box(13, 36, 3, 0.3, 5, 0, 0x5d6b86, 1.7),
  box(11.7, 36, 0.3, 1.6, 5),
  box(14.3, 36, 0.3, 1.6, 5),
];

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const settings = readSettings();
const solids = new Solids(boxes, SIZE, SIZE);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1322);
scene.add(buildGraybox(boxes), new THREE.HemisphereLight(0xbcd2ff, 0x3a3344, 2.4));
const moon = new THREE.DirectionalLight(0xffffff, 2.2);
moon.position.set(34, 30, 40);
moon.target.position.set(22, 0, 22);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, far: 90 });
scene.add(moon, moon.target);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(VIEW.walk.lens, 1, 0.05, 200);
const controls = new Controls(renderer.domElement, settings);
const shoulder = new ShoulderCamera(camera, solids);
const { team, weapons } = readChoice();
const walker = new Fighter(0, team, 'You', weapons);
walker.human = true;

let figure: Figure | null = null;
let running = false;
let rest = 0;
let held = false;

const intro = get('intro');
const start = get<HTMLButtonElement>('start');
get('keyboard').textContent = {
  safe: 'Enter opens full screen, so Ctrl+W does not close the game.',
  asked: 'This browser cannot block Ctrl+W, so it asks before closing the game. Use C if you prefer.',
  open: 'Careful: in this test page Ctrl+W still closes the tab. To walk crouched, use Ctrl with the arrow keys.',
}[keysAre];

function respawn(): void {
  walker.place(START.x, 0, START.z, 0);
  shoulder.cut();
  controls.face(0);
}

function show(): void {
  const mode = walker.human ? 'New movement' : 'Walls and reload as in today’s game';
  get('zone').textContent = running && !held ? `${mode} · with Ctrl, walk with the arrow keys: Ctrl+W closes this tab` : mode;
}

controls.onPause = () => {
  running = false;
  controls.stop();
  intro.hidden = false;
  start.textContent = 'Resume';
  start.focus();
};

start.addEventListener('click', () => {
  running = true;
  intro.hidden = true;
  controls.start();
  void holdKeys().then((done) => {
    held = done;
    show();
  });
});

window.addEventListener('keydown', ({ code, repeat }) => {
  if (!running || repeat) return;
  if (code === 'KeyB') respawn();
  if (code === 'KeyT') {
    walker.human = !walker.human;
    show();
  }
});

function step(): void {
  walker.intent = { ...controls.read(walker), fire: false };
  // There is nothing to shoot at here, so the magazine always has room for a reload.
  if (walker.intent.reload) walker.ammo[walker.slot] = Math.min(walker.ammo[walker.slot], walker.weapon.magazine - 1);
  Object.assign(walker.look, { yaw: controls.yaw, pitch: controls.pitch });
  walker.step(TICK, solids.near(walker.body.x, walker.body.z, 2.5));
}

function resize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();
respawn();
show();

function frame(seconds: number): void {
  if (running) for (rest += seconds; rest >= TICK; rest -= TICK) step();
  figure?.update(running ? seconds : 0, rest / TICK);
  const place = figure?.root.position ?? new THREE.Vector3(walker.body.x, walker.body.y, walker.body.z);
  shoulder.look(place, controls.yaw, controls.pitch, walker.crouched, seconds);
  const stance = shoulder.stance(walker.sprinting, walker.aim, VIEW.aim, seconds);
  const hidden = shoulder.follow(stance, seconds);
  if (figure) figure.root.visible = !hidden;
  const share = walker.reload === null ? 1 : walker.reload / walker.weapon.reload;
  get('reload').hidden = share === 1;
  get<HTMLProgressElement>('loaded').value = share;
  camera.fov = stance.lens;
  camera.updateProjectionMatrix();
}

const progress = get<HTMLProgressElement>('progress');
progress.max = Armory.files + 1;
const done = () => {
  progress.value++;
};
const loader = new ModelLoader(1024);
const armory = new Armory();
Promise.all([Kit.load(loader, TEAMS[team].character, done), armory.load(loader, done)])
  .then(([kit]) => {
    figure = new Figure(kit, armory, walker);
    scene.add(figure.root);
    progress.remove();
    document.body.dataset.ready = 'true';
  })
  .catch((error) => {
    console.error(error);
    get('keyboard').textContent = 'The character could not be loaded. Reload the page to try again.';
  });

const timer = new THREE.Timer();
let automatic = true;
renderer.setAnimationLoop((time) => {
  timer.update(time);
  if (!automatic) return;
  frame(Math.min(timer.getDelta(), 0.1));
  renderer.render(scene, camera);
});

if (new URLSearchParams(location.search).has('prueba')) {
  Object.assign(window, { prueba: { walker, controls, camera, frame, manual: () => (automatic = false), draw: () => renderer.render(scene, camera) } });
}
