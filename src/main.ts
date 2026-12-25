import * as THREE from 'three';
import './style.css';
import { readChoice, readSettings } from './menu/settings';
import { QUALITY, ModelLoader, World, createRenderer, type Quality } from './mundo';
import { Armory } from './partida/armas';
import { Fighter } from './partida/combatiente';
import { CROUCH_DROP, TEAMS } from './partida/datos';
import { Controls } from './partida/entrada';
import { Figure, Kit } from './partida/figura';
import { TICK } from './partida/partida';
import { Solids } from './partida/solidos';
import { MAP_SIZE, SPAWN, ZONES, buildMap } from './zocalo';

type View = 'third' | 'first' | 'aerial';

const EYE_HEIGHT = 1.65;
const CAMERA_DISTANCE = 3.6;
const SHOULDER = 0.6;
const WALL = 0.25;
const WALKING_LENS = { fov: 70, near: 0.05, far: 600 };
const AERIAL_LENS = { fov: 12, near: 100, far: 2500 };
const FALL_LIMIT = -20;
const INTERACTION_RANGE = 2.5;
const UPPER_FLOOR = 3.5;

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const settings = readSettings();
const quality = settings.quality as Quality;
get('layout').textContent = settings.layout;

const map = buildMap();
const solids = new Solids(map.boxes.filter((box) => box.solid), MAP_SIZE.width, MAP_SIZE.depth);
const world = new World(map, quality);
const { scene } = world;
const centerX = MAP_SIZE.width / 2;
const centerZ = MAP_SIZE.depth / 2;

const { team, weapons } = readChoice();
const walker = new Fighter(0, team, 'Tú', weapons);
const marker = new THREE.Mesh(
  new THREE.ConeGeometry(2, 5.5, 4).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }),
);
marker.renderOrder = 1;
scene.add(marker);

const camera = new THREE.PerspectiveCamera();
const renderer = createRenderer(quality);
document.body.prepend(renderer.domElement);
const controls = new Controls(renderer.domElement, settings);

let figure: Figure | null = null;
let view: View = 'third';
let walkingView: View = 'third';
let running = false;
let rest = 0;
let crouchView = 0;

const intro = get('intro');
const start = get<HTMLButtonElement>('start');
const zoneLabel = get('zone');

function setView(next: View): void {
  view = next;
  if (next !== 'aerial') walkingView = next;
  marker.visible = next === 'aerial';
  world.setAerial(next === 'aerial');
  Object.assign(camera, next === 'aerial' ? AERIAL_LENS : WALKING_LENS);
  camera.updateProjectionMatrix();
}

function respawn(): void {
  walker.place(SPAWN.x, SPAWN.y, SPAWN.z, 0);
  controls.face(0);
}

controls.onPause = () => {
  running = false;
  controls.stop();
  intro.hidden = false;
  start.textContent = 'Continuar';
  start.focus();
};

start.addEventListener('click', () => {
  running = true;
  intro.hidden = true;
  controls.start();
});

window.addEventListener('keydown', ({ code, repeat }) => {
  if (!running || repeat) return;
  if (code === 'KeyV') setView(view === 'third' ? 'first' : 'third');
  if (code === 'KeyM') setView(view === 'aerial' ? walkingView : 'aerial');
  if (code === 'KeyR') respawn();
});

function step(): void {
  // Aquí se camina con el arma en las manos, pero no se dispara.
  walker.intent = { ...controls.read(walker), fire: false, aim: false, reload: false };
  Object.assign(walker.look, { yaw: view === 'aerial' ? 0 : controls.yaw, pitch: 0 });
  walker.step(TICK, solids.near(walker.body.x, walker.body.z, INTERACTION_RANGE));
  if (walker.body.y < FALL_LIMIT) respawn();
}

const eye = new THREE.Vector3();

function clearDistance(way: THREE.Vector3, limit: number): number {
  return Math.max(0, solids.ray(eye.x, eye.y, eye.z, way.x, way.y, way.z, limit + WALL).distance - WALL);
}

function placeCamera(seconds: number): void {
  if (view === 'aerial') {
    const halfTangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const span = Math.max(MAP_SIZE.depth, MAP_SIZE.width / camera.aspect) * 1.06;
    camera.position.set(centerX, span / 2 / halfTangent, centerZ);
    camera.rotation.set(-Math.PI / 2, 0, 0);
    marker.position.set(walker.body.x, 40, walker.body.z);
    marker.rotation.y = walker.facing;
    return;
  }
  crouchView = THREE.MathUtils.damp(crouchView, walker.crouched ? CROUCH_DROP : 0, 14, seconds);
  const { x, y, z } = figure?.root.position ?? walker.body;
  camera.rotation.set(controls.pitch, controls.yaw, 0, 'YXZ');
  eye.set(x, y + EYE_HEIGHT - crouchView, z);
  let distance = 0;
  if (view === 'third') {
    const side = new THREE.Vector3(Math.cos(controls.yaw), 0, -Math.sin(controls.yaw));
    eye.addScaledVector(side, clearDistance(side, SHOULDER));
    const back = camera.getWorldDirection(new THREE.Vector3()).negate();
    distance = clearDistance(back, CAMERA_DISTANCE);
    eye.addScaledVector(back, distance);
  }
  camera.position.copy(eye);
  if (figure) figure.root.visible = distance > 0.7;
}

function showZone(): void {
  const { x, y, z } = walker.body;
  const zone = ZONES.find(
    ({ area: [x0, z0, x1, z1], underground: below = false }) => below === y < -2 && x >= x0 && x <= x1 && z >= z0 && z <= z1,
  );
  const place = zone?.name ?? 'Calle';
  const name = y > UPPER_FLOOR ? `${place}, arriba` : place;
  if (zoneLabel.textContent !== name) zoneLabel.textContent = name;
}

function resize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY[quality].ratio));
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();
respawn();
setView('third');

const progress = get<HTMLProgressElement>('progress');
progress.max = World.fileCount(map) + Armory.files + 1;
const done = () => {
  progress.value++;
};
const loader = new ModelLoader(QUALITY[quality].detail);
const skins = new ModelLoader(QUALITY[quality].skin);
const armory = new Armory();
void Promise.all([Kit.load(skins, TEAMS[team].character, done), armory.load(loader, done), world.load(loader, done)]).then(([kit]) => {
  figure = new Figure(kit, armory, walker);
  scene.add(figure.root);
  progress.remove();
  document.body.dataset.ready = 'true';
});

const timer = new THREE.Timer();
renderer.setAnimationLoop((time) => {
  timer.update(time);
  const seconds = Math.min(timer.getDelta(), 0.1);
  if (running) for (rest += seconds; rest >= TICK; rest -= TICK) step();
  figure?.update(running ? seconds : 0, rest / TICK);
  placeCamera(seconds);
  showZone();
  world.update(camera.position);
  renderer.render(scene, camera);
});
