import * as THREE from 'three';
import './style.css';
import { enterFullscreen } from '../fullscreen';
import { readSettings } from '../menu/settings';
import { ShoulderCamera } from '../partida/camara';
import { Fighter } from '../partida/combatiente';
import { VIEW } from '../partida/datos';
import { Controls } from '../partida/entrada';
import { TICK } from '../partida/partida';
import { Solids } from '../partida/solidos';
import { solidBoxes } from './ground';
import { Picture } from './picture';
import { loadPlace } from './place';
import { uniforms } from './surfaces';
import { Today } from './today';

const SPAWN = { x: 32.6, y: 0.15, z: 83, yaw: 0 };
const EXPOSURE = { open: 0.62, arcade: 1.75 };

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const settings = readSettings();
const query = new URLSearchParams(location.search);
get('layout').textContent = settings.layout;
const intro = get('intro');
const start = get<HTMLButtonElement>('start');
const progress = get<HTMLProgressElement>('progress');
const label = get('label');

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = false;
document.body.prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(VIEW.walk.lens, 1, 0.05, 600);
const solids = new Solids(solidBoxes(), 200, 170);
const walker = new Fighter(0, 'red', 'You', ['colibri', 'jaguar']);
walker.human = true;
const controls = new Controls(renderer.domElement, settings);
const shoulder = new ShoulderCamera(camera, solids);

let picture: Picture | undefined;
let today: Today | undefined;
let comparing = false;
let running = false;
let rest = 0;

function respawn(): void {
  walker.place(SPAWN.x, SPAWN.y, SPAWN.z, SPAWN.yaw);
  shoulder.cut();
  controls.face(SPAWN.yaw);
}

function resize(): void {
  const ratio = Math.min(window.devicePixelRatio, 2);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(ratio);
  renderer.setSize(window.innerWidth, window.innerHeight);
  picture?.resize();
  today?.resize(ratio);
}

async function compare(): Promise<void> {
  if (!today) {
    label.textContent = 'Loading the current look';
    today = new Today();
    renderer.domElement.after(today.canvas);
    today.resize(Math.min(window.devicePixelRatio, 2));
    await today.load();
  }
  comparing = !comparing;
  today.canvas.hidden = !comparing;
  label.textContent = comparing ? 'Current look' : 'Realistic look';
}

let switching: Promise<void> | undefined;
window.addEventListener('keydown', ({ code, repeat }) => {
  if (!running || repeat) return;
  if (code === 'KeyR') respawn();
  if (code === 'KeyB') switching ??= compare().finally(() => (switching = undefined));
});
window.addEventListener('resize', resize);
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

function step(): void {
  walker.intent = { ...controls.read(walker), fire: false, aim: false, reload: false };
  Object.assign(walker.look, { yaw: controls.yaw, pitch: 0 });
  walker.step(TICK, solids.near(walker.body.x, walker.body.z, 2.5));
  if (walker.body.y < -10) respawn();
}

const feet = new THREE.Vector3();
function placeCamera(seconds: number): void {
  const share = rest / TICK;
  const { body, before } = walker;
  feet.set(before.x + (body.x - before.x) * share, before.y + (body.y - before.y) * share, before.z + (body.z - before.z) * share);
  shoulder.look(feet, controls.yaw, controls.pitch, walker.crouched, seconds);
  camera.position.copy(shoulder.eye);
}

function adapt(seconds: number): void {
  const { x, y, z } = camera.position;
  const inside = x < 36 && y < 4 && ((z > 46 && z < 84) || z > 92);
  const outward = inside ? Math.max(0, camera.getWorldDirection(new THREE.Vector3()).x) : 1;
  const goal = THREE.MathUtils.lerp(EXPOSURE.arcade, EXPOSURE.open, inside ? outward * outward * 0.75 : 1);
  picture!.exposure = seconds > 0 ? THREE.MathUtils.damp(picture!.exposure, goal, 2.2, seconds) : goal;
}

function draw(seconds: number): void {
  uniforms.seconds.value += seconds;
  adapt(seconds);
  if (comparing && today) today.draw(camera, seconds);
  else picture!.draw(camera);
}

respawn();
resize();
void loadPlace(renderer, (share) => (progress.value = share)).then((scene) => {
  picture = new Picture(renderer, scene, (object) => !(object instanceof THREE.Mesh) || object.name === 'sky' || Boolean(object.userData.mirrored));
  resize();
  progress.remove();
  start.disabled = false;
  start.textContent = 'Enter';
  let automatic = true;
  const timer = new THREE.Timer();
  renderer.setAnimationLoop((time) => {
    timer.update(time);
    if (!automatic) return;
    const seconds = Math.min(timer.getDelta(), 0.1);
    if (running) for (rest += seconds; rest >= TICK; rest -= TICK) step();
    placeCamera(seconds);
    draw(seconds);
  });
  if (query.has('test')) {
    Object.assign(window, {
      test: { renderer, camera, scene, picture, walker, controls, draw, step, compare, manual: () => (automatic = false), today: () => today },
    });
  }
  document.body.dataset.ready = 'true';
});
