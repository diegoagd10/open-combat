import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import luzUrl from '../../art/modelos/luz.glb?url';
import './demo.css';
import { MuzzleFlash, type FlashStyle } from './fogonazo';
import { Aim, DamageRing } from './pantalla';
import { Particles, type Surface } from './particulas';
import { Sounds } from './sonido';

type WeaponName = 'colibri' | 'jaguar' | 'garza';
type Weapon = {
  wait: number;
  automatic: boolean;
  pellets: number;
  spread: number;
  body: number;
  head: number;
  kick: number;
  beam: { width: number; life: number };
  flash: FlashStyle;
};

const WEAPONS: Record<WeaponName, Weapon> = {
  colibri: {
    wait: 0.1,
    automatic: true,
    pellets: 1,
    spread: 0.008,
    body: 20,
    head: 30,
    kick: 0.25,
    beam: { width: 0.014, life: 0.07 },
    flash: { color: 0x3df5e4, size: 0.5, life: 0.055, light: 14, spikes: 6, smoke: 1 },
  },
  jaguar: {
    wait: 1,
    automatic: false,
    pellets: 9,
    spread: 0.05,
    body: 13,
    head: 13,
    kick: 0.9,
    beam: { width: 0.012, life: 0.1 },
    flash: { color: 0xff3fa4, size: 1.05, life: 0.1, light: 40, spikes: 10, smoke: 7 },
  },
  garza: {
    wait: 1.9,
    automatic: false,
    pellets: 1,
    spread: 0,
    body: 85,
    head: 170,
    kick: 0.7,
    beam: { width: 0.028, life: 0.28 },
    flash: { color: 0xffa52e, size: 0.85, life: 0.12, light: 30, spikes: 4, smoke: 4 },
  },
};

const ANGLES = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };
type From = keyof typeof ANGLES;
const DAMAGE = 20;
const RECOVERY_WAIT = 30;
const RECOVERY_SPEED = 25;
const SLOW = 0.15;
const LUZ_SCALE = 1.73;
const GROUND_HEIGHT = 0;
const RIVAL_HEALTH = 100;
const RIVAL_RETURN = 1.8;

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = get<HTMLCanvasElement>('view');
const help = get('help');
const slow = get<HTMLInputElement>('slow');
const sound = get<HTMLInputElement>('sound');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1120);
scene.fog = new THREE.Fog(0x0a1120, 14, 34);
const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 80);

const moon = new THREE.DirectionalLight(0xbfd2ff, 2.1);
moon.position.set(-5, 9, 6);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
moon.shadow.normalBias = 0.03;
Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 6, bottom: -9, near: 1, far: 26 });
const lamp = new THREE.PointLight(0xffb066, 26, 16, 1.8);
lamp.position.set(3.2, 3.6, -4.6);
scene.add(moon, new THREE.HemisphereLight(0x9fb6e6, 0x2a2420, 1.1), lamp);

const targets: THREE.Mesh[] = [];

function pattern(width: number, height: number, draw: (paint: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const image = document.createElement('canvas');
  image.width = width;
  image.height = height;
  draw(image.getContext('2d')!);
  const texture = new THREE.CanvasTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

const speckle = (paint: CanvasRenderingContext2D, size: number, amount: number) => {
  for (let i = 0; i < amount; i++) {
    paint.fillStyle = `rgb(${Math.random() < 0.5 ? '0 0 0' : '255 255 255'} / ${Math.random() * 9}%)`;
    paint.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 5, 1 + Math.random() * 5);
  }
};

const STONE = pattern(512, 512, (paint) => {
  paint.fillStyle = '#4b443d';
  paint.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 6; row++) {
    for (let column = -1; column < 4; column++) {
      const shade = 104 + Math.random() * 26;
      paint.fillStyle = `rgb(${shade} ${shade * 0.92} ${shade * 0.82})`;
      paint.fillRect(column * 170 + (row % 2) * 85 + 3, row * 85.4 + 3, 164, 79);
    }
  }
  speckle(paint, 512, 2600);
});

const WOOD = pattern(512, 512, (paint) => {
  for (let board = 0; board < 6; board++) {
    const x = board * 85.4;
    const shade = 92 + Math.random() * 26;
    paint.fillStyle = `rgb(${shade} ${shade * 0.64} ${shade * 0.4})`;
    paint.fillRect(x, 0, 83, 512);
    paint.strokeStyle = 'rgb(30 14 5 / 28%)';
    for (let line = 0; line < 9; line++) {
      const start = x + 4 + Math.random() * 74;
      paint.beginPath();
      paint.moveTo(start, 0);
      paint.bezierCurveTo(start + 7, 170, start - 7, 340, start + 3, 512);
      paint.stroke();
    }
  }
});

const METAL = pattern(512, 512, (paint) => {
  for (let y = 0; y < 512; y += 32) {
    const shine = paint.createLinearGradient(0, y, 0, y + 32);
    shine.addColorStop(0, '#76838f');
    shine.addColorStop(0.45, '#4a5661');
    shine.addColorStop(1, '#20272e');
    paint.fillStyle = shine;
    paint.fillRect(0, y, 512, 32);
  }
  speckle(paint, 512, 700);
});

const GROUND = pattern(512, 512, (paint) => {
  paint.fillStyle = '#3a3b40';
  paint.fillRect(0, 0, 512, 512);
  paint.strokeStyle = 'rgb(0 0 0 / 45%)';
  paint.lineWidth = 4;
  for (let line = 0; line <= 512; line += 128) {
    paint.strokeRect(line, -4, 128, 520);
    paint.strokeRect(-4, line, 520, 128);
  }
  speckle(paint, 512, 3000);
});
GROUND.wrapS = GROUND.wrapT = THREE.RepeatWrapping;
GROUND.repeat.set(14, 14);

function solid(geometry: THREE.BufferGeometry, material: THREE.Material, surface: Surface, parent: THREE.Object3D = scene): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.surface = surface;
  targets.push(mesh);
  parent.add(mesh);
  return mesh;
}

function wall(x: number, turn: number, map: THREE.Texture, surface: Surface, roughness: number, metalness: number): void {
  const mesh = solid(new THREE.BoxGeometry(2.7, 3, 0.3), new THREE.MeshStandardMaterial({ map, roughness, metalness }), surface);
  mesh.position.set(x, 1.5, -8 + Math.abs(x) * 0.22);
  mesh.rotation.y = turn;
}

const floor = solid(new THREE.PlaneGeometry(44, 44), new THREE.MeshStandardMaterial({ map: GROUND, roughness: 0.92 }), 'stone');
floor.rotation.x = -Math.PI / 2;
floor.castShadow = false;
wall(-2.85, 0.2, STONE, 'stone', 0.95, 0);
wall(0, 0, WOOD, 'wood', 0.85, 0);
wall(2.85, -0.2, METAL, 'metal', 0.42, 0.75);

function skyline(): void {
  const windows = pattern(256, 256, (paint) => {
    paint.fillStyle = '#05070d';
    paint.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 6; row++) {
      for (let column = 0; column < 8; column++) {
        if (Math.random() > 0.3) continue;
        paint.fillStyle = Math.random() < 0.75 ? '#9c6a35' : '#2b7f86';
        paint.fillRect(column * 32 + 10, row * 42 + 12, 12, 20);
      }
    }
  });
  const material = new THREE.MeshBasicMaterial({ map: windows, fog: false, color: 0x8c93a8 });
  let x = -30;
  while (x < 30) {
    const width = 5 + Math.random() * 4;
    const height = 6 + Math.random() * 5;
    const building = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    building.position.set(x + width / 2, height / 2, -26 - Math.random() * 2);
    scene.add(building);
    x += width;
  }
}
skyline();

class Rival {
  private readonly root = new THREE.Group();
  private health = RIVAL_HEALTH;
  private down = 0;

  constructor(x: number, z: number) {
    const suit = new THREE.MeshStandardMaterial({ color: 0x2b2a35, roughness: 0.7 });
    const light = new THREE.MeshStandardMaterial({ color: 0x20040f, emissive: 0xff2f8f, emissiveIntensity: 2.4 });
    const body = solid(new THREE.CapsuleGeometry(0.27, 0.92, 6, 20), suit, 'body', this.root);
    body.position.y = 0.76;
    const head = solid(new THREE.SphereGeometry(0.15, 24, 16), suit, 'body', this.root);
    head.position.y = 1.6;
    head.userData.head = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.018, 8, 32), light);
    band.position.y = 1.02;
    band.rotation.x = Math.PI / 2;
    const visor = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.014, 8, 24), light);
    visor.position.y = 1.62;
    visor.rotation.x = Math.PI / 2;
    this.root.add(band, visor);
    body.userData.rival = head.userData.rival = this;
    this.root.position.set(x, 0, z);
    scene.add(this.root);
  }

  get standing(): boolean {
    return this.health > 0;
  }

  hurt(damage: number): boolean {
    if (!this.standing) return false;
    this.health -= damage;
    if (this.standing) return false;
    this.down = 0;
    return true;
  }

  update(seconds: number): void {
    if (this.standing) {
      this.root.rotation.x = THREE.MathUtils.damp(this.root.rotation.x, 0, 9, seconds);
      return;
    }
    this.down += seconds;
    this.root.rotation.x = -Math.min(1, (this.down / 0.45) ** 2) * (Math.PI / 2);
    this.root.position.y = Math.min(0.24, this.down);
    if (this.down < RIVAL_RETURN) return;
    this.root.position.y = 0;
    this.health = RIVAL_HEALTH;
  }
}

const rivals = [new Rival(-1.35, -6.2), new Rival(1.75, -6.6)];

const particles = new Particles();
const flash = new MuzzleFlash(particles);
scene.add(particles.root, flash.root);
const ring = new DamageRing(get('damage'));
const aim = new Aim(get('aim'));
const sounds = new Sounds();

let health = 100;
let calm = Infinity;
let weapon: WeaponName = 'colibri';
let firing = false;
let wait = 0;
let kick = 0;
const pointer = new THREE.Vector2(0.12, 0.08);
const ray = new THREE.Raycaster();
const direct = new THREE.Raycaster();
const goal = new THREE.Vector3(0, 1.3, -7);

function showHealth(): void {
  const value = Math.round(health);
  get<HTMLMeterElement>('health').value = value;
  get<HTMLOutputElement>('points').value = String(value);
  ring.setHealth(health);
}

function receive(from: From): void {
  sounds.unlock();
  health = health <= DAMAGE ? 100 : health - DAMAGE;
  calm = 0;
  ring.hit(ANGLES[from], DAMAGE);
  sounds.play('body', 0.7, from === 'left' ? -0.7 : from === 'right' ? 0.7 : 0);
  showHealth();
}

type Actor = { root: THREE.Object3D; mixer: THREE.AnimationMixer; aiming: THREE.AnimationAction; shooting: THREE.AnimationAction; muzzle: THREE.Object3D; grip: THREE.Object3D };
let luz: Actor | null = null;
const muzzle = new THREE.Vector3();
const grip = new THREE.Vector3();
const barrel = new THREE.Vector3(0, 0, -1);

function readWeapon(actor: Actor): void {
  actor.root.updateMatrixWorld(true);
  actor.muzzle.getWorldPosition(muzzle);
  actor.grip.getWorldPosition(grip);
  barrel.copy(muzzle).sub(grip).normalize();
}

function lookAhead(point: THREE.Vector2): THREE.Intersection | undefined {
  ray.setFromCamera(point, camera);
  return ray.intersectObjects(targets, false).find(({ object }) => object.userData.rival?.standing !== false);
}

function shoot(): void {
  if (!luz) return;
  const { pellets, spread, beam, flash: style, body, head, kick: push } = WEAPONS[weapon];
  readWeapon(luz);
  flash.fire(style, muzzle, barrel);
  sounds.play(weapon, weapon === 'colibri' ? 0.35 : 0.6);
  kick = Math.min(1, kick + push);
  aim.kick(push);
  let mark: 'body' | 'head' | 'down' | null = null;
  const heard = new Set<Surface>();
  for (let i = 0; i < pellets; i++) {
    const angle = Math.random() * Math.PI * 2;
    const open = Math.sqrt(Math.random()) * spread;
    const point = new THREE.Vector2(pointer.x + (Math.cos(angle) * open) / camera.aspect, pointer.y + Math.sin(angle) * open);
    const hit = lookAhead(point);
    const aimed = hit?.point ?? ray.ray.at(30, new THREE.Vector3());
    const reach = aimed.clone().sub(muzzle);
    direct.set(muzzle, reach.clone().normalize());
    direct.far = reach.length() + 0.05;
    const found = direct.intersectObjects(targets, false).find(({ object }) => object.userData.rival?.standing !== false);
    const end = found?.point ?? aimed;
    particles.beam(muzzle, end, style.color, beam.width, beam.life);
    if (!found?.normal) continue;
    const { surface, rival, head: onHead } = found.object.userData as { surface: Surface; rival?: Rival; head?: boolean };
    const normal = found.normal.clone().transformDirection(found.object.matrixWorld);
    particles.impact(surface, found.point, normal, style.color, GROUND_HEIGHT, pellets > 1 ? 0.35 : 1);
    heard.add(surface);
    if (!rival) continue;
    if (rival.hurt(onHead ? head : body)) mark = 'down';
    else if (mark !== 'down') mark = onHead ? 'head' : mark ?? 'body';
  }
  for (const surface of heard) sounds.play(surface, 0.45, pointer.x * 0.5);
  if (mark) aim.hit(mark);
}

canvas.addEventListener('pointermove', (event) => follow(event));
canvas.addEventListener('pointerdown', (event) => {
  follow(event);
  canvas.setPointerCapture(event.pointerId);
  sounds.unlock();
  firing = true;
});
for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, () => (firing = false));
window.addEventListener('blur', () => (firing = false));

function follow(event: PointerEvent): void {
  pointer.set((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2);
  aim.move(event.clientX, event.clientY);
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-from]')) {
  button.addEventListener('click', () => receive(button.dataset.from as From));
}
for (const input of document.querySelectorAll<HTMLInputElement>('[name=weapon]')) {
  input.addEventListener('change', () => {
    weapon = input.value as WeaponName;
    wait = 0;
  });
}
sound.addEventListener('change', () => (sounds.on = sound.checked));
get<HTMLFormElement>('panel').addEventListener('submit', (event) => event.preventDefault());

const eye = new THREE.Vector3();
const target = new THREE.Vector3();

function resize(): void {
  const { innerWidth: width, innerHeight: height } = window;
  const narrow = width / height < 1;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.fov = narrow ? 72 : 56;
  eye.set(narrow ? 0.5 : 0.75, narrow ? 2 : 1.95, narrow ? 4.4 : 3.1);
  target.set(narrow ? 0.12 : 0.3, narrow ? 0.45 : 1.05, -6);
  camera.updateProjectionMatrix();
  aim.move(((pointer.x + 1) / 2) * width, ((1 - pointer.y) / 2) * height);
}
window.addEventListener('resize', resize);
resize();
showHealth();

function step(real: number): void {
  const seconds = slow.checked ? real * SLOW : real;
  const hit = lookAhead(pointer);
  if (hit) goal.lerp(hit.point, 1 - Math.exp(-14 * real));
  wait = Math.max(0, wait - seconds);
  if (luz) {
    luz.mixer.update(seconds);
    const busy = firing && WEAPONS[weapon].automatic;
    luz.shooting.weight = THREE.MathUtils.damp(luz.shooting.weight, busy ? 1 : 0, 18, seconds);
    luz.aiming.weight = 1 - luz.shooting.weight;
    readWeapon(luz);
    const wanted = Math.atan2(goal.x - grip.x, goal.z - grip.z);
    const current = Math.atan2(barrel.x, barrel.z);
    const turn = Math.atan2(Math.sin(wanted - current), Math.cos(wanted - current));
    luz.root.rotation.y += turn * (1 - Math.exp(-12 * real));
    readWeapon(luz);
    flash.move(muzzle);
    if (firing && wait === 0) {
      wait = WEAPONS[weapon].wait;
      shoot();
      if (!WEAPONS[weapon].automatic) firing = false;
    }
  }
  kick = THREE.MathUtils.damp(kick, 0, 11, seconds);
  for (const rival of rivals) rival.update(seconds);
  flash.update(seconds);
  particles.update(seconds, renderer.domElement.height);
  calm += real;
  if (calm > RECOVERY_WAIT && health < 100) {
    health = Math.min(100, health + RECOVERY_SPEED * real);
    showHealth();
  }
  camera.position.copy(eye);
  camera.position.z += still.matches ? 0 : kick * 0.05;
  camera.lookAt(target);
}

const still = matchMedia('(prefers-reduced-motion: reduce)');
const timer = new THREE.Timer();
renderer.setAnimationLoop((time) => {
  timer.update(time);
  step(Math.min(timer.getDelta(), 0.05));
  renderer.render(scene, camera);
});

new GLTFLoader().load(
  luzUrl,
  ({ scene: root, animations }) => {
    const mixer = new THREE.AnimationMixer(root);
    const action = (name: string) => mixer.clipAction(animations.find((clip) => clip.name === name)!).play();
    const actor: Actor = {
      root,
      mixer,
      aiming: action('Apuntar'),
      shooting: action('Disparar'),
      muzzle: root.getObjectByName('Boca')!,
      grip: root.getObjectByName('Gatillo')!,
    };
    actor.shooting.weight = 0;
    root.scale.setScalar(LUZ_SCALE);
    root.traverse((item) => {
      item.castShadow = item.receiveShadow = true;
      item.frustumCulled = false;
    });
    actor.muzzle.traverse((item) => item.layers.disableAll());
    scene.add(root);
    luz = actor;
    help.textContent = 'Apunta con el ratón o con el dedo y mantén presionado para disparar. Dale a la piedra, la madera, el metal y los dos blancos. Luz sostiene la Colibrí con los tres disparos.';
    document.body.dataset.ready = 'true';
  },
  (progress) => {
    if (progress.total) help.textContent = `Cargando a Luz: ${Math.round((progress.loaded / progress.total) * 100)}%`;
  },
  () => (help.textContent = 'No se pudo cargar a Luz. Recarga la página para intentarlo otra vez.'),
);
