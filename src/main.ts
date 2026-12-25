import { readSettings } from './menu/settings';
import * as THREE from 'three';
import './style.css';
import { Character } from './character';
import { Dodge, type Side } from './dodge';
import { buildGraybox } from './graybox';
import { jump, move, nearby, rayDistance, type Body } from './physics';
import { MAP_SIZE, SPAWN, ZONES, buildZocalo } from './zocalo';

type View = 'third' | 'first' | 'aerial';

const WALK_SPEED = 5;
const RUN_SPEED = 8.5;
const EYE_HEIGHT = 1.65;
const CAMERA_DISTANCE = 3.6;
const SHOULDER = 0.6;
const WALKING_LENS = { fov: 70, near: 0.05, far: 600 };
const AERIAL_LENS = { fov: 12, near: 100, far: 2500 };
const settings = readSettings();
document.querySelector('#layout')!.textContent = settings.layout;
const LOOK_SPEED = 0.0023 * settings.speed / 100;
const FALL_LIMIT = -20;
const INTERACTION_RANGE = 8;
const UPPER_FLOOR = 3.5;

const boxes = buildZocalo();
const solids = boxes.filter((box) => box.solid);
const roof = buildGraybox(boxes.filter((box) => box.roof));
const structure = buildGraybox(boxes.filter((box) => !box.roof));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe4e4e4);
const fog = new THREE.Fog(0xe4e4e4, 60, 260);
scene.add(structure, roof);

const centerX = MAP_SIZE.width / 2;
const centerZ = MAP_SIZE.depth / 2;
const sun = new THREE.DirectionalLight(0xffffff, 2.4);
sun.position.set(centerX - 85, 145, centerZ + 60);
sun.target.position.set(centerX, 0, centerZ);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.normalBias = 0.08;
Object.assign(sun.shadow.camera, { left: -135, right: 135, top: 115, bottom: -115, near: 1, far: 360 });
scene.add(sun, sun.target, new THREE.HemisphereLight(0xffffff, 0x8a8a8a, 1.7));

const character = new Character();
const marker = new THREE.Mesh(
  new THREE.ConeGeometry(2, 5.5, 4).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x000000, depthTest: false }),
);
marker.renderOrder = 1;
scene.add(character.root, marker);

const camera = new THREE.PerspectiveCamera();
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
document.body.prepend(renderer.domElement);

const body: Body = { ...SPAWN, verticalSpeed: 0, grounded: true };
const keys = new Set<string>();
const dodge = new Dodge();
let view: View = 'third';
let walkingView: View = 'third';
let yaw = 0;
let pitch = -0.08;
let smoothY = body.y;
let surroundings = solids;

const intro = document.querySelector<HTMLElement>('#intro')!;
const zoneLabel = document.querySelector<HTMLElement>('#zone')!;

function setView(next: View): void {
  view = next;
  if (next !== 'aerial') walkingView = next;
  roof.visible = next !== 'aerial';
  marker.visible = next === 'aerial';
  scene.fog = next === 'aerial' ? null : fog;
  Object.assign(camera, next === 'aerial' ? AERIAL_LENS : WALKING_LENS);
  camera.updateProjectionMatrix();
}

function respawn(): void {
  Object.assign(body, SPAWN, { verticalSpeed: 0, grounded: true });
  dodge.reset();
  smoothY = body.y;
  yaw = 0;
  pitch = -0.08;
}

async function capturePointer(): Promise<void> {
  try {
    await renderer.domElement.requestPointerLock();
  } catch {
    document.body.classList.add('drag-to-look');
  }
}

const start = document.querySelector<HTMLButtonElement>('#start')!;

function pause() {
  keys.clear();
  dodge.forgetTap();
  intro.hidden = false;
  start.textContent = 'Continuar';
  start.focus();
}

// Con el ratón capturado, el navegador consume Esc y libera el puntero.
document.addEventListener('pointerlockchange', () => {
  if (!document.pointerLockElement && intro.hidden) pause();
});

start.addEventListener('click', () => {
  intro.hidden = true;
  void capturePointer();
});
renderer.domElement.addEventListener('click', () => void capturePointer());

window.addEventListener('mousemove', (event) => {
  const looking = document.pointerLockElement === renderer.domElement || (event.buttons & 1) === 1;
  if (!looking || !intro.hidden) return;
  yaw -= event.movementX * LOOK_SPEED;
  pitch = THREE.MathUtils.clamp(pitch - event.movementY * LOOK_SPEED, -1.4, 1.4);
});

window.addEventListener('keydown', (event) => {
  if (!intro.hidden) return;
  if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
  if (event.repeat) return;
  if (event.key === 'Escape') {
    if (document.pointerLockElement) document.exitPointerLock();
    else pause();
    return;
  }
  keys.add(event.code);
  const side = sideOf(event.code);
  if (side) dodge.tap(side, event.timeStamp / 1000, heading(), body);
  if (event.code === 'Space' && !dodge.active) jump(body);
  if (event.code === 'KeyV') setView(view === 'third' ? 'first' : 'third');
  if (event.code === 'KeyM') setView(view === 'aerial' ? walkingView : 'aerial');
  if (event.code === 'KeyR') respawn();
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());

const RIGHT_KEYS = ['KeyD', 'ArrowRight'];
const LEFT_KEYS = ['Key' + settings.layout[1], 'ArrowLeft'];
const sideOf = (code: string): Side | 0 => (RIGHT_KEYS.includes(code) ? 1 : LEFT_KEYS.includes(code) ? -1 : 0);
const heading = () => (view === 'aerial' ? 0 : yaw);
const pressed = (...codes: string[]) => (codes.some((code) => keys.has(code)) ? 1 : 0);

function step(seconds: number): void {
  const forward = pressed('Key' + settings.layout[0], 'ArrowUp') - pressed('KeyS', 'ArrowDown');
  const right = pressed(...RIGHT_KEYS) - pressed(...LEFT_KEYS);
  const length = Math.hypot(forward, right) || 1;
  const speed = pressed('ShiftLeft', 'ShiftRight') ? RUN_SPEED : WALK_SPEED;
  const angle = heading();
  const dodging = dodge.active;
  const velocity = dodging
    ? dodge.advance(seconds, body)
    : {
        x: ((right * Math.cos(angle) - forward * Math.sin(angle)) / length) * speed,
        z: ((-right * Math.sin(angle) - forward * Math.cos(angle)) / length) * speed,
      };
  if (!dodging) dodge.rest(seconds);
  const { x, z } = body;
  surroundings = nearby(solids, x, z, INTERACTION_RANGE);
  move(body, velocity.x, velocity.z, seconds, surroundings);
  if (body.y < FALL_LIMIT) respawn();

  if (view === 'aerial' && !dodging && (forward || right)) yaw = Math.atan2(-velocity.x, -velocity.z);
  smoothY = body.grounded ? THREE.MathUtils.damp(smoothY, body.y, 18, seconds) : body.y;
  character.root.position.set(body.x, smoothY, body.z);
  character.root.rotation.y = yaw;
  character.animate(dodging ? 0 : Math.hypot(body.x - x, body.z - z), !dodging && (forward !== 0 || right !== 0), seconds);
  character.lean(dodge.lean, dodge.spread);
  marker.position.set(body.x, 40, body.z);
  marker.rotation.y = yaw;
}

const look = new THREE.Vector3();
const side = new THREE.Vector3();
const pivot = new THREE.Vector3();

function clearDistance(from: THREE.Vector3, direction: THREE.Vector3, limit: number): number {
  const distance = rayDistance(
    [from.x, from.y, from.z],
    [direction.x, direction.y, direction.z],
    limit + 0.25,
    surroundings,
  );
  return Math.max(0, distance - 0.25);
}

function placeCamera(): void {
  if (view === 'aerial') {
    const halfTangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const span = Math.max(MAP_SIZE.depth, MAP_SIZE.width / camera.aspect) * 1.06;
    camera.position.set(centerX, span / 2 / halfTangent, centerZ);
    camera.rotation.set(-Math.PI / 2, 0, 0);
    character.root.visible = true;
    return;
  }
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  pivot.set(body.x, smoothY + EYE_HEIGHT, body.z);
  if (view === 'first') {
    camera.position.copy(pivot);
    character.root.visible = false;
    return;
  }
  side.set(Math.cos(yaw), 0, -Math.sin(yaw));
  pivot.addScaledVector(side, clearDistance(pivot, side, SHOULDER));
  camera.getWorldDirection(look).negate();
  const distance = clearDistance(pivot, look, CAMERA_DISTANCE);
  camera.position.copy(pivot).addScaledVector(look, distance);
  character.root.visible = distance > 0.7;
}

function showZone(): void {
  const underground = body.y < -2;
  const zone = ZONES.find(
    ({ area: [x0, z0, x1, z1], underground: below = false }) =>
      below === underground && body.x >= x0 && body.x <= x1 && body.z >= z0 && body.z <= z1,
  );
  const place = zone?.name ?? 'Calle';
  const name = body.y > UPPER_FLOOR ? `${place}, arriba` : place;
  if (zoneLabel.textContent !== name) zoneLabel.textContent = name;
}

function resize(): void {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  const ratio = settings.quality === 'Baja' ? 0.75 : settings.quality === 'Media' ? 1 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, ratio));
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
resize();
setView('third');
step(0);

const timer = new THREE.Timer();
renderer.setAnimationLoop((time) => {
  timer.update(time);
  if (intro.hidden) step(Math.min(timer.getDelta(), 0.05));
  placeCamera();
  showZone();
  renderer.render(scene, camera);
});
