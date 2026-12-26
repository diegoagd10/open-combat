import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import sky from '../../art/models/luces/cielo.webp';
import plaza from '../../art/models/plaza/plaza.glb?url';
import catedral from '../../art/models/catedral/catedral-lejos.glb?url';
import sagrario from '../../art/models/sagrario/sagrario-lejos.glb?url';
import palacio from '../../art/models/palacio-nacional/palacio-nacional-lejos.glb?url';
import './demo.css';
import { FLAG, Flag } from './flag';

// Prototype page for the flag. It uses the pole, the lights and the far
// buildings of the game, but not the match.
const POLE = new THREE.Vector3(93, 0, 93);
const WINDS = {
  light: { speed: 4.6, gusts: 0.3 },
  medium: { speed: 6.4, gusts: 0.35 },
  strong: { speed: 11, gusts: 0.3 },
};
const VIEWS = {
  plaza: { eye: [101, 1.9, 118], target: [97.5, 21, 93], lens: 55 },
  close: { eye: [99, 25, 108], target: [98.2, 25.8, 93], lens: 45 },
  balcony: { eye: [73, 8.5, 146], target: [95, 21, 93], lens: 38 },
} satisfies Record<string, { eye: [number, number, number]; target: [number, number, number]; lens: number }>;

const canvas = document.getElementById('view') as HTMLCanvasElement;
const panel = document.getElementById('panel') as HTMLFormElement;
const help = document.getElementById('help')!;
const chosen = (name: string) => new FormData(panel).get(name) as string;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101933);
scene.fog = new THREE.Fog(0x101933, 50, 230);
const moon = new THREE.DirectionalLight(0x9db7ff, 1.85);
moon.position.set(-70, 110, 60);
scene.add(moon, new THREE.HemisphereLight(0x97a9df, 0x76637b, 1.86));
const street = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ color: 0x23242e, roughness: 0.9 }),
);
street.position.set(100, 0, 85);
scene.add(street);
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
const orbit = new OrbitControls(camera, canvas);
orbit.enablePan = false;
orbit.maxDistance = 60;
orbit.minDistance = 6;

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
let flag: Flag | undefined;
let still: THREE.Object3D | undefined;

function choose(): void {
  if (!flag || !still) return;
  flag.visible = chosen('flag') === 'waving';
  still.visible = !flag.visible;
  Object.assign(flag.cloth.wind, WINDS[chosen('wind') as keyof typeof WINDS]);
}

function look(): void {
  const { eye, target, lens } = VIEWS[chosen('from') as keyof typeof VIEWS];
  camera.position.set(...eye);
  orbit.target.set(...target);
  // Keep the whole flag on narrow screens.
  camera.fov = camera.aspect < 1 ? Math.min(85, lens * 1.35) : lens;
  camera.updateProjectionMatrix();
  orbit.update();
}

panel.addEventListener('change', ({ target }) => {
  if ((target as HTMLInputElement).name === 'from') look();
  else choose();
});

function resize(): void {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  look();
}
addEventListener('resize', resize);
resize();

async function load(): Promise<void> {
  new THREE.TextureLoader().load(sky, (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = texture;
  });
  const kit = (await loader.loadAsync(plaza)).scene;
  const pole = kit.getObjectByName('bandera')!;
  const [x, y, z] = pole.userData.pivot as [number, number, number];
  pole.position.add(POLE).sub(new THREE.Vector3(x, y, z));
  scene.add(pole);
  const paving = kit.getObjectByName('piso');
  if (paving) scene.add(paving);
  pole.traverse((item) => {
    if (item instanceof THREE.Mesh && item.material.name === 'Cutout Tricolor') still = item;
  });
  const fabric = ((still as THREE.Mesh).material as THREE.MeshStandardMaterial).clone();
  fabric.vertexColors = false;
  flag = new Flag(fabric);
  flag.position.set(POLE.x + FLAG.hoist, FLAG.top, POLE.z);
  scene.add(flag);
  choose();
  // Let the wind take the cloth before the first look.
  for (let i = 0; i < 240; i++) flag.cloth.step();
  help.textContent = 'Drag to look around. Scroll or pinch to zoom.';
  document.body.dataset.ready = 'true';
  const files = await Promise.allSettled([catedral, sagrario, palacio].map((url) => loader.loadAsync(url)));
  for (const file of files) if (file.status === 'fulfilled') scene.add(file.value.scene);
}
load().catch(() => {
  help.textContent = 'The plaza did not load. Reload the page to try again.';
});

const timer = new THREE.Timer();
const tick = (time: number) => {
  timer.update(time);
  flag?.update(timer.getDelta());
  orbit.update();
  renderer.render(scene, camera);
};
renderer.setAnimationLoop(tick);
// Lets a script stop the clock and draw chosen moments.
Object.assign(window, {
  prototype: {
    stop: () => renderer.setAnimationLoop(null),
    draw(seconds: number) {
      for (let left = seconds; left > 0.001; left -= 1 / 60) flag?.update(1 / 60);
      renderer.render(scene, camera);
      return canvas.toDataURL('image/jpeg', 0.9);
    },
  },
});
