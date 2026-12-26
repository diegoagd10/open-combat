import * as THREE from 'three';
import './style.css';
import { connectToMenu } from './frame';
import { enterFullscreen } from './fullscreen';
import { readChoice, readSettings } from './menu/settings';
import { QUALITY, ModelLoader, World, createRenderer, type Quality } from './mundo';
import { Armory } from './partida/armas';
import { Fighter } from './partida/combatiente';
import { ShoulderCamera } from './partida/camara';
import { VIEW } from './partida/datos';
import { Controls } from './partida/entrada';
import { Figure, Kit } from './partida/figura';
import { TICK } from './partida/partida';
import { Solids } from './partida/solidos';
import { createView } from './vista';
import { MAP_SIZE, SPAWN, ZONES, buildMap } from './zocalo';

type View = 'third' | 'first' | 'aerial';

const WALKING_LENS = { fov: VIEW.walk.lens, near: 0.05, far: 600 };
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

const { team, character, weapons } = readChoice();
const walker = new Fighter(0, team, 'You', weapons, undefined, character);
walker.human = true;
const marker = new THREE.Mesh(
  new THREE.ConeGeometry(2, 5.5, 4).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }),
);
marker.renderOrder = 1;
scene.add(marker);

const camera = new THREE.PerspectiveCamera();
const renderer = createRenderer(quality);
connectToMenu(renderer);
const screen = createView(renderer, scene, map.boxes, quality === 'Ultra');
document.body.prepend(renderer.domElement);
const controls = new Controls(renderer.domElement, settings);

let figure: Figure | null = null;
let view: View = 'third';
let walkingView: View = 'third';
let running = false;
let rest = 0;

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
  shoulder.cut();
  controls.face(0);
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
  enterFullscreen();
});

window.addEventListener('keydown', ({ code, repeat }) => {
  if (!running || repeat) return;
  if (code === 'KeyV') setView(view === 'third' ? 'first' : 'third');
  if (code === 'KeyM') setView(view === 'aerial' ? walkingView : 'aerial');
  if (code === 'KeyR') respawn();
});

function step(): void {
  // Here you walk with the weapon in your hands, but you cannot shoot.
  walker.intent = { ...controls.read(walker), fire: false, aim: false, reload: false };
  Object.assign(walker.look, { yaw: view === 'aerial' ? 0 : controls.yaw, pitch: 0 });
  walker.step(TICK, solids.near(walker.body.x, walker.body.z, INTERACTION_RANGE));
  if (walker.body.y < FALL_LIMIT) respawn();
}

const shoulder = new ShoulderCamera(camera, solids);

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
  const place = figure?.root.position ?? new THREE.Vector3(walker.body.x, walker.body.y, walker.body.z);
  shoulder.look(place, controls.yaw, controls.pitch, walker.crouched, seconds);
  if (view === 'first') {
    camera.position.copy(shoulder.eye);
    if (figure) figure.root.visible = false;
    return;
  }
  const stance = shoulder.stance(walker.sprinting, 0, VIEW.aim, seconds);
  const hidden = shoulder.follow(stance, seconds);
  if (figure) figure.root.visible = !hidden;
  if (Math.abs(camera.fov - stance.lens) > 0.01) {
    camera.fov = stance.lens;
    camera.updateProjectionMatrix();
  }
}

function showZone(): void {
  const { x, y, z } = walker.body;
  const zone = ZONES.find(
    ({ area: [x0, z0, x1, z1], underground: below = false }) => below === y < -2 && x >= x0 && x <= x1 && z >= z0 && z <= z1,
  );
  const place = zone?.name ?? 'Street';
  const name = y > UPPER_FLOOR ? `${place}, upper floor` : place;
  if (zoneLabel.textContent !== name) zoneLabel.textContent = name;
}

function resize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, QUALITY[quality].ratio));
  renderer.setSize(window.innerWidth, window.innerHeight);
  screen.resize();
}
window.addEventListener('resize', resize);
resize();
respawn();
setView('third');

const progress = get<HTMLProgressElement>('progress');
progress.max = World.fileCount(map) + Armory.files + Kit.files([character]).length;
const done = () => {
  progress.value++;
};
const loader = new ModelLoader(QUALITY[quality].detail);
const skins = new ModelLoader(QUALITY[quality].skin);
const armory = new Armory();
void Promise.all([Kit.load(skins, [character], done), armory.load(loader, done), world.load(loader, done)]).then(([kits]) => {
  figure = new Figure(kits[character], armory, walker);
  scene.add(figure.root);
  screen.ready();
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
  world.update(camera.position, 1, seconds);
  screen.draw(camera);
});
