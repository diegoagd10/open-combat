import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Occlusion, type KitName, type Part, type Rect } from './geometry';
import { Flag } from './flag/flag';
import { buildGraybox } from './graybox';
import { FOOTPRINTS, batchBuilding, buildingView, distantGeometry, nightMaterial, takeStillFlag, unpackKit, type Fixture, type Placement } from './modelos';
import type { ShrinkRequest } from './shrink';
import { MAP_SIZE, type ZocaloMap } from './zocalo';
import sky from '../art/models/luces/cielo.webp';

const FILES = {
  ...import.meta.glob<string>('../art/models/*/{monte-de-piedad,hotel,catedral,sagrario,palacio-nacional,ayuntamiento,edificio-gemelo,portales,ruinas,puente,plaza,calle,luces}{,-lejos}.glb', {
    query: '?url',
    import: 'default',
    eager: true,
  }),
  ...import.meta.glob<string>(
    [
      '../art/modelos/{auto,taxi,camion-caja,camion-lona}{,-lejos}.glb',
      '../art/modelos/{bateria,carrete,bascula,calavera,calavera-cubica,generador}.glb',
    ],
    { query: '?url', import: 'default', eager: true },
  ),
};

export type Quality = 'Baja' | 'Media' | 'Alta' | 'Ultra';

// `detail`: maximum width of the textures. `skin`: that of the characters, which are seen from closer.
export const QUALITY: Record<Quality, { ratio: number; shadow: number; near: number; detail: number; skin: number; lamps: number }> = {
  Baja: { ratio: 0.75, shadow: 0, near: 15, detail: 512, skin: 1024, lamps: 5 },
  Media: { ratio: 1, shadow: 2048, near: 26, detail: 1024, skin: 1024, lamps: 5 },
  Alta: { ratio: 2, shadow: 4096, near: 50, detail: 1024, skin: 2048, lamps: 5 },
  Ultra: { ratio: 2, shadow: 8192, near: 90, detail: 2048, skin: 2048, lamps: 12 },
};

const NIGHT = 0x101933;
const SHADOW_REACH = 42;
const PROP_REACH = 45;
const LAMP_REACH = 40;
const MOON = new THREE.Vector3(-70, 110, 60);

// Lamps already visible in the models. Only the nearest ones give light.
const WARM = 0xffa451;
const CYAN = 0x07dcff;
const MAGENTA = 0xff079d;
type Lamp = readonly [x: number, y: number, z: number, color?: number, power?: number];
const LAMPS: readonly Lamp[] = [
  ...[6.7, 32.3].flatMap((z) => [9, 21.7, 30].flatMap((x) => [[x, 3.1, z] as const, [x, 7.5, z] as const])),
  [7.5, 3.1, 18.7], [30, 3.1, 18.7], [7.5, 7.5, 23], [30, 7.5, 23], [16.7, 3.2, 13], [21, 3.2, 25],
  [18.7, 7.4, 11, CYAN], [18.7, 7.4, 27.4, CYAN], [10.8, 7.4, 16, CYAN], [26.4, 7.4, 16, CYAN],
  [33.6, 7, 11, MAGENTA], [2.4, 7, 15, MAGENTA], [33.6, 2.9, 8, MAGENTA], [33.6, 2.9, 26, MAGENTA], [2.4, 2.9, 15, MAGENTA],
  [6.9, 3, 143.2], [12.5, 3, 148.8], [26.4, 3, 143.2], [31, 3, 148.8], [4.5, 3, 157.5], [15, 3, 162.8], [24, 3, 157.5], [30.7, 3, 162.8],
  [7, 7.7, 142.2], [17.2, 7.7, 146.7], [27, 7.7, 142.2], [11, 7.7, 154.1], [23, 7.7, 154.1], [27, 7.7, 159.8], [5, 7.7, 165.1], [30.8, 7.7, 165.1],
  [7.5, 2.5, 137.2], [27.5, 2.5, 137.2], [36.8, 2.5, 150.5],
  [34.3, 7.4, 144.5, CYAN], [11.6, 6.3, 168.2, CYAN], [13, 3.3, 139.8, CYAN],
  [27, 7.3, 149, MAGENTA], [1.8, 7.3, 161.4, MAGENTA], [13, 3.1, 155, MAGENTA],
  ...[50, 58, 66, 74, 82, 96, 104, 112, 120, 128].map((z) => [33, 3.1, z] as const),
  ...[51, 65, 77, 97, 111, 123].flatMap((z) => [[20, 3.2, z] as const, [16, 7.4, z] as const]),
  ...[6, 16, 26].flatMap((z) => [[82, 6, z] as const, [96, 6, z] as const]),
  [122, 3.1, 12.9], [122, 3.1, 20.8], [123.4, 3.1, 31.1], [122, 7.9, 13.4], [122, 7.9, 22.3], [122, 7.9, 32.1],
  [121.5, 2.5, 38.9], [121.5, 2.5, 7.1], [130.9, 2.5, 29.5],
  [118.9, 2.4, 25.8, CYAN], [115.5, 6.2, 17, CYAN], [128.5, 2.2, 13, CYAN],
  [124.1, 2.4, 24.6, MAGENTA], [115.5, 6.2, 36, MAGENTA], [122.4, 6.6, 26.3, MAGENTA],
  [89, 6, 35], [70, 6.8, 18], [108, 6.8, 18],
  ...[[107, 149.5], [118, 149.5], [129, 149.5], [108, 166.1], [124.8, 166.1], [118, 163.5], [111.5, 156.3], [124.5, 160.8]]
    .flatMap(([x, z]) => [[x, 3.2, z] as const, [x, 7.9, z] as const]),
  [118, 2.6, 145.2], [103.4, 2.4, 160.5], [132.6, 2.4, 160.5], [130.4, 2.7, 164.5], [130.4, 6.7, 164],
  [118, 7.2, 168.4, CYAN], [130.4, 7.6, 151.7, CYAN], [125.4, 3.4, 160.3, CYAN],
  [109.2, 7.7, 156.2, MAGENTA], [105.7, 3.2, 158, MAGENTA], [111.8, 6.4, 168.4, MAGENTA],
  [70, 3.3, 151], [58, 3.2, 158], [82, 3.2, 158], [70, 7.4, 150], [70, 7.4, 166],
  ...[54, 72, 90, 110, 128, 146].flatMap((z) => [[157, 3.3, z] as const, [157, 7.6, z] as const, [194, 3.3, z] as const]),
  [176, 3.4, 78], [176, 3.4, 121], [176, 7.6, 78], [176, 7.6, 121], [176, 3.4, 48], [176, 3.4, 151],
  [151, 4.6, 67], [151, 4.6, 100], [151, 4.6, 133],
  [60.9, 2.67, 116.5, WARM, 8], [68.1, 2.67, 116.5, WARM, 8], [64.4, 2.78, 119], [64, 2.68, 121.5, WARM, 9],
  [68, 2.57, 124.68, WARM, 10], [63.98, 2.57, 113.32, WARM, 10], [56.8, 2.57, 119, WARM, 9], [72.2, 2.57, 119, WARM, 9],
  [116.61, 3.94, 67.66, CYAN], [119.87, 3.94, 67.66, MAGENTA], [123.13, 3.94, 67.66, MAGENTA], [126.39, 3.94, 67.66, CYAN],
  [121.5, 3.22, 63.64, MAGENTA, 20],
  [121, 2.45, 121.8, WARM, 10], [121, 2.45, 112.2, WARM, 10], [125.1, 3.76, 117, WARM, 11], [116.9, 3.76, 117, WARM, 11],
  [121, 5, 119.12, WARM, 12], [121, 5, 114.88, WARM, 12], [92.54, 3.5, 92.65, CYAN, 9], [93.46, 3.5, 93.35, MAGENTA, 9],
  [57.7, 0.53, 127.5, CYAN, 6], [123.3, 0.53, 59.5, MAGENTA, 6],
  [61.4, -1.12, 127.5, WARM, 9], [119.4, -1.12, 59.5, WARM, 9],
  [69.13, -0.97, 127.5, CYAN, 12], [73.71, -1.02, 126.4, MAGENTA, 10],
  [111.3, -1.03, 60.9, CYAN, 11], [114.4, -0.97, 59.5, MAGENTA, 10],
  [96, 4, 48], [96, 4, 134], [46, 4, 90], [140, 4, 90], [140, 4, 130], [44, 4, 140], [98, 4, 158], [166.66, -0.12, 10.5], [166.66, -0.12, 21.5],
  [168.66, 1.88, 10.5], [168.66, 1.88, 21.5], [170.66, 3.88, 10.5], [170.66, 3.88, 21.5],
  [158.35, 2.74, 13.51, CYAN], [158.35, 2.74, 18.48, MAGENTA], [172.51, 2.74, 33.64, CYAN], [178.48, 2.74, 33.64, MAGENTA],
  [187.64, 2.74, 15.97], [175.52, 2.74, 2.35], [173.98, 6.9, 14.52, CYAN], [173.98, 6.9, 17.48, MAGENTA],
  ...[133.88, 142.88, 151.88, 160.88, 169.88].map((x) => [x, 5.99, 14.75, MAGENTA] as const),
  ...[138.38, 147.38, 156.38, 165.38].map((x) => [x, 5.99, 17.25, CYAN] as const),
];

let shrinker: Worker | undefined;

function shrinkAside(image: ImageBitmap, options: ImageBitmapOptions): Promise<ImageBitmap> {
  shrinker ??= new Worker(new URL('./shrink.ts', import.meta.url), { type: 'module' });
  const { port1, port2 } = new MessageChannel();
  const request: ShrinkRequest = { image, options, reply: port2 };
  return new Promise((resolve, reject) => {
    port1.onmessage = ({ data }: MessageEvent<ImageBitmap | string>) => {
      port1.close();
      if (typeof data === 'string') reject(new Error(data));
      else resolve(data);
    };
    shrinker!.onerror = ({ message }) => reject(new Error(message));
    shrinker!.postMessage(request, [image, port2]);
  });
}

// Shrinks the large textures before sending them to the graphics card.
export class ModelLoader extends GLTFLoader {
  constructor(private readonly limit: number, private readonly background = false) {
    super();
    this.setMeshoptDecoder(MeshoptDecoder);
    // Use the GLTF parser's cache. Opening every embedded WebP at once can
    // spend an entire frame creating blob URLs, even with threaded Meshopt.
    if (background) this.register((parser) => ({
      name: 'building-textures',
      async beforeRoot() {
        const count = parser.json.textures?.length ?? 0;
        for (let i = 0; i < count; i += 3) {
          await nextFrame();
          const batch = [];
          for (let j = i; j < Math.min(count, i + 3); j++) batch.push(parser.getDependency('texture', j));
          await Promise.all(batch);
        }
      },
    }));
  }

  override async loadAsync(url: string): Promise<GLTF> {
    const file = await super.loadAsync(url);
    const textures = (await file.parser.getDependencies('texture')) as THREE.Texture[];
    const sources = [...new Set(textures.map(({ source }) => source))];
    if (this.background) {
      for (const source of sources) await this.shrink(source);
    } else await Promise.all(sources.map((source) => this.shrink(source)));
    return file;
  }

  private async shrink(source: THREE.Texture['source']): Promise<void> {
    const image = source.data;
    if (!(image instanceof ImageBitmap)) return;
    const share = this.limit / Math.max(image.width, image.height);
    if (share >= 1) return;
    const options: ImageBitmapOptions = {
      resizeWidth: Math.round(image.width * share),
      resizeHeight: Math.round(image.height * share),
      resizeQuality: 'high',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
    };
    if (this.background) {
      source.data = await shrinkAside(image, options);
      return;
    }
    source.data = await createImageBitmap(image, options);
    image.close();
  }
}

// The pit already cuts a hole in the ground. The span over the road is only
// a detail range, so it must not cut another hole through the pavement.
const LANDMARKS = {
  ...FOOTPRINTS,
  ruinas: [[158, 2, 188, 34]],
  puente: [[130, 14.45, 171, 17.55]],
} satisfies Partial<Record<Part, readonly Rect[]>>;
type BuildingName = keyof typeof LANDMARKS;

// Prepare the Catedral and the glass at Monte de Piedad during loading. The
// remaining close-ups share a single queue to keep the first download small.
const INITIAL = new Set<BuildingName>(['monte-de-piedad', 'catedral']);
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

// The match already calls compileAsync under its loading screen. Free roam
// renders while loading and can run the same setup once the map is ready.
export class MapScene extends THREE.Scene {
  initialize?: (renderer: THREE.WebGLRenderer) => void;
  finish?: Finish;
  views?: readonly THREE.Camera[];
}

export interface Finish {
  load(): Promise<void>;
  kind(name: string): number;
  refine(material: THREE.MeshStandardMaterial, paving: boolean): void;
}

function textures(root: THREE.Object3D): Set<THREE.Texture> {
  const maps = new Set<THREE.Texture>();
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) maps.add(value);
    }
  });
  return maps;
}

// A single upload of the Hotel atlas can block WebGL for 26 ms. Allocate
// storage first, transfer at most 512K pixels per frame, then build mipmaps.
async function upload(renderer: THREE.WebGLRenderer, texture: THREE.Texture): Promise<void> {
  if (!(texture instanceof THREE.DataTexture) || !texture.image.data) {
    renderer.initTexture(texture);
    return;
  }
  const { width, height, data } = texture.image;
  texture.source.dataReady = false;
  texture.mipmapsAutoUpdate = false;
  renderer.initTexture(texture);
  texture.source.dataReady = true;
  const rows = Math.max(1, Math.floor((512 * 1024) / width));
  const dst = new THREE.Vector2();
  for (let y = 0; y < height; y += rows) {
    await nextFrame();
    const h = Math.min(rows, height - y);
    const pixels = new Uint8Array(data.buffer, data.byteOffset + 4 * y * width, 4 * width * h);
    const strip = new THREE.DataTexture(pixels, width, h);
    texture.mipmapsAutoUpdate = y + h === height;
    renderer.copyTextureToTexture(strip, texture, null, dst.set(0, y));
  }
}

type View = Awaited<ReturnType<typeof buildingView>>;

interface Building {
  near?: View;
  far: View;
  areas: readonly Rect[];
  bounds: THREE.Box3;
  detail?: (pause: () => Promise<void>) => Promise<View | undefined>;
}

type Copies = THREE.InstancedMesh | { batch: THREE.BatchedMesh; ids: number[] };

interface Flock {
  places: { matrix: THREE.Matrix4; bounds: THREE.Box3; mesh?: Copies; slot?: number }[];
  near: Copies;
  far: Copies;
  detail?: number;
  range?: number;
}

const placeMatrix = ({ x, y, z, yaw }: Placement) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);

function distanceTo([x0, z0, x1, z1]: Rect, x: number, z: number): number {
  return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
}

// These sources contribute to the static colour only. Keep the column
// tubes, altar candles and porch lamps anchored to their actual meshes.
const SPILL: readonly Lamp[] = [
  ...[8.5, 14.5, 20.5, 26.5].flatMap((z) => [77.5, 83.5, 94.5, 100.5].flatMap((x) => [
    [x - 0.55, 3.5, z, CYAN, 16] as const, [x + 0.55, 4.45, z, MAGENTA, 17] as const,
    [x, 2.3, z + 0.17, WARM, 7] as const,
  ])),
  ...[66.8, 71.6, 74.8, 80.2, 85.3, 92.7, 97.8, 103.2, 106.4, 111.2]
    .map((x) => [x, 3, 39.6, WARM, 18] as const),
  ...[85.2, 89, 92.8].map((x) => [x, 2.7, 4.35, 0xff8e28, 49] as const),
  [89, 5.1, 2.6, WARM, 57], [77.3, 9.8, 38, CYAN, 42], [100.6, 9.8, 38, MAGENTA, 42],
  [89, 3.9, 35.6, WARM, 48],
  [163.2, 0.75, 27.7, WARM, 14],
  [71.9, -1.8, 128.2, MAGENTA, 7],
];

// Store diffuse spill once, independent of the camera and the active
// point lights. Half-metre cells in plan and one metre per vertical slice.
function bounce(sources: Lamp[], map: ZocaloMap): THREE.Data3DTexture {
  const width = MAP_SIZE.width * 2, depth = MAP_SIZE.depth * 2, height = 16;
  const pixels = new Uint8Array(width * depth * height * 4);
  const tint = new THREE.Color();
  for (const lamp of sources) {
    // WebKit (Safari) can fail with "undefined is not a function" when an array with fewer items
    // is unpacked in a busy loop, as in [x, y, z, color, power]. Then the game never loads.
    const [x, y, z] = lamp;
    const { 3: color = WARM, 4: power = 26 } = lamp;
    tint.set(color);
    const radius = Math.min(8, 3 + Math.sqrt(power));
    const x0 = Math.max(0, Math.floor((x - radius) * 2)), x1 = Math.min(width, Math.ceil((x + radius) * 2));
    const z0 = Math.max(0, Math.floor((z - radius) * 2)), z1 = Math.min(depth, Math.ceil((z + radius) * 2));
    for (let k = 0; k < height; k++) {
      const dy = k - 3.5 - y;
      // The subway is under a solid deck. The open excavation has no deck.
      if (x < 134 && z > 52 && z < 134 && (k < 4) !== (y < 0)) continue;
      if (Math.abs(dy) > radius) continue;
      for (let j = z0; j < z1; j++) {
        const d = dy * dy + ((j + 0.5) / 2 - z) ** 2;
        for (let i = x0; i < x1; i++) {
          const r2 = d + ((i + 0.5) / 2 - x) ** 2;
          if (r2 >= radius * radius) continue;
          const glow = 32 * power * (1 - r2 / (radius * radius)) ** 2 / (1.12 + r2);
          const p = 4 * ((k * depth + j) * width + i);
          pixels[p] = Math.min(255, pixels[p] + glow * tint.r);
          pixels[p + 1] = Math.min(255, pixels[p + 1] + glow * tint.g);
          pixels[p + 2] = Math.min(255, pixels[p + 2] + glow * tint.b);
          // A narrower lobe in the alpha channel is reflected by wet paving.
          const core = Math.max(0, 1 - (r2 - dy * dy * 0.77) / 2.2);
          pixels[p + 3] = Math.max(pixels[p + 3], core * core * 255);
        }
      }
    }
  }
  // Do not project reflections from behind the parked trucks onto the road.
  for (const box of map.boxes) {
    if (box.part !== 'vehiculos' || !box.solid) continue;
    const sideways = Math.abs(Math.sin(box.yaw)) > 0.5;
    const w = (sideways ? box.depth : box.width) + 1;
    const d = (sideways ? box.width : box.depth) + 1;
    for (let k = 4; k < 5 + box.y + box.height / 2; k++) {
      for (let j = Math.max(0, Math.floor(2 * box.z - d)); j < Math.min(depth, 2 * box.z + d); j++) {
        for (let i = Math.max(0, Math.floor(2 * box.x - w)); i < Math.min(width, 2 * box.x + w); i++) {
          pixels[4 * ((k * depth + j) * width + i) + 3] = 0;
        }
      }
    }
  }
  const texture = new THREE.Data3DTexture(pixels, width, depth, height);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export class World {
  readonly scene = new MapScene();
  private readonly fog = new THREE.Fog(NIGHT, 50, 230);
  private readonly parts = new Map<Part | undefined, { roof: THREE.Group; structure: THREE.Group; replaced: boolean }>();
  private readonly models = new THREE.Group();
  private readonly buildings: Building[] = [];
  private readonly flocks: Flock[] = [];
  private readonly occlusion: Occlusion;
  private readonly frusta = [new THREE.Frustum(), new THREE.Frustum()];
  private readonly clip = new THREE.Matrix4();
  private readonly instance = new THREE.Matrix4();
  private readonly moon = new THREE.DirectionalLight(0x9db7ff, 1.85);
  private readonly sources: Lamp[] = [...LAMPS];
  private readonly lamps: readonly THREE.PointLight[];
  private readonly closest: Lamp[] = [];
  private readonly distances: Float64Array;
  private readonly field: THREE.Data3DTexture;
  private readonly shaded = new WeakSet<THREE.Material>();
  private flag?: Flag;
  private flagSeen = false;
  private detailQueue = Promise.resolve();
  private ready = false;
  private preview?: { renderer: THREE.WebGLRenderer; camera: THREE.Camera };
  private updateShadows?: () => void;
  private aerial = false;
  private readonly seen = new THREE.Vector3(Infinity, 0, 0);

  constructor(
    private readonly map: ZocaloMap,
    private readonly quality: Quality,
  ) {
    this.lamps = Array.from({ length: QUALITY[quality].lamps }, () => new THREE.PointLight(WARM, 0, 17, 1.6));
    this.distances = new Float64Array(this.lamps.length + 1);
    for (const { name, x, z, yaw = 0 } of map.kits.plaza) {
      if (name.startsWith('puesto')) {
        this.sources.push([x - 1.23, 2.19, z + 0.52, WARM, 4.3], [x + 0.41, 2.33, z + 0.14, name === 'puesto1' ? CYAN : MAGENTA, 5.2]);
      } else if (name === 'quiosco') {
        this.sources.push([x + 1.54 * Math.sin(yaw), 2.13, z + 1.54 * Math.cos(yaw), WARM, 5]);
      }
    }
    for (const { name, x, z, yaw = 0 } of map.kits.calle) {
      if (name !== 'pilar' && name !== 'gabinete') continue;
      const side = name === 'pilar' ? 1 : -1;
      this.sources.push([x + Math.sin(yaw) * side, -1.02, z + Math.cos(yaw) * side, name === 'pilar' ? CYAN : MAGENTA, 10]);
    }
    for (const { name, x, z, y = 0, yaw = 0, scale = [1, 1, 1] } of map.kits.luces) {
      const lantern = name === 'farol', box = name === 'caja-electrica';
      const depth = (lantern ? 0.78 : box ? 0.42 : 0.7) * scale[2];
      const lift = (lantern ? -0.32 : box ? 0.25 : 0) * scale[1];
      const color = lantern ? WARM : box || name === 'neon-cian' ? CYAN : MAGENTA;
      const power = lantern ? 14 : box ? 0.36 : name === 'serpiente' ? 9 : 8;
      this.sources.push([x + depth * Math.sin(yaw), y + lift, z + depth * Math.cos(yaw), color, power]);
    }
    const spill: Lamp[] = [...this.sources, ...SPILL];
    for (const { name, x, z, yaw = 0 } of map.kits.plaza) {
      if (name !== 'quiosco') continue;
      spill.push([x + 1.48 * Math.cos(yaw), 2.55, z - 1.48 * Math.sin(yaw), CYAN, 11],
        [x - 1.48 * Math.cos(yaw), 2.55, z + 1.48 * Math.sin(yaw), MAGENTA, 11]);
    }
    this.field = bounce(spill, map);
    this.occlusion = new Occlusion(map.boxes.filter((b) => b.part && b.part in LANDMARKS), map.openings);
    this.scene.onBeforeRender = (renderer, _scene, camera) => {
      if (!this.ready) {
        this.preview ??= { renderer, camera };
        return;
      }
      this.scene.initialize?.(renderer);
      this.prepare(camera, renderer);
    };
    const names = new Set(map.boxes.map(({ part }) => part));
    for (const name of names) {
      const boxes = map.boxes.filter(({ part }) => part === name);
      const roof = buildGraybox(boxes.filter((box) => box.roof));
      const structure = buildGraybox(boxes.filter((box) => !box.roof));
      this.parts.set(name, { roof, structure, replaced: false });
      this.scene.add(roof, structure);
    }
    const size = QUALITY[quality].shadow;
    this.moon.castShadow = size > 0;
    this.moon.shadow.mapSize.set(size || 1, size || 1);
    this.moon.shadow.normalBias = 0.06;
    this.moon.shadow.bias = -0.0004;
    const reach = SHADOW_REACH;
    Object.assign(this.moon.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 320 });
    this.moon.shadow.camera.updateProjectionMatrix();
    this.scene.background = new THREE.Color(NIGHT);
    new THREE.TextureLoader().load(sky, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.mapping = THREE.EquirectangularReflectionMapping;
      this.scene.background = texture;
    });
    this.scene.add(this.models, this.moon, this.moon.target, new THREE.HemisphereLight(0x97a9df, 0x76637b, 1.86), ...this.lamps);
    this.setAerial(false);
  }

  // If a model does not load, its boxes stay visible.
  async load(loader: GLTFLoader, done: () => void): Promise<void> {
    const detailLoader = new ModelLoader(QUALITY[this.quality].detail, true);
    const get = async (path: string, reader = loader) => {
      const model = await reader.loadAsync(FILES[path]).then(({ scene }) => scene, () => undefined);
      model?.traverse((item) => { item.receiveShadow = true; });
      return model;
    };
    const building = async (name: BuildingName) => {
      const folder = name === 'puente' ? 'ruinas' : name;
      const path = `../art/models/${folder}/${name}`;
      const read = async (suffix: string, pause?: () => Promise<void>) => {
        const model = await get(path + suffix + '.glb', pause ? detailLoader : loader);
        if (!model) return;
        model.name = name + suffix;
        await batchBuilding(model, pause, undefined, this.scene.finish?.kind);
        model.traverse((item) => {
          if (item instanceof THREE.Mesh) this.light(item.material);
        });
        return buildingView(model, pause);
      };
      const far = await read('-lejos');
      done();
      const preload = INITIAL.has(name);
      const near = preload || !far ? await read('') : undefined;
      if (preload) done();
      const first = far ?? near;
      if (!first) return;
      this.models.add(first.model);
      const target: Building = { far: first, areas: LANDMARKS[name], bounds: new THREE.Box3().setFromObject(first.model) };
      if (far && near) {
        this.models.add(near.model);
        target.bounds.expandByObject(near.model);
        target.near = near;
      } else if (far && !preload) target.detail = (pause) => read('', pause);
      this.buildings.push(target);
      this.parts.get(name)!.replaced = true;
    };
    const flock = async (name: Placement['name'], places: Placement[], vehicle: boolean) => {
      const [near, far] = await Promise.all([
        get(`../art/modelos/${name}.glb`),
        vehicle ? get(`../art/modelos/${name}-lejos.glb`) : undefined,
      ]);
      done();
      if (vehicle) done();
      if (!near) return false;
      const spread = async (model: THREE.Group, fraction: number) => {
        let source: THREE.Mesh | undefined;
        model.updateMatrixWorld(true);
        model.traverse((item) => {
          if (item instanceof THREE.Mesh) source ??= item;
        });
        const geometry = source!.geometry;
        if (vehicle) this.light(source!.material);
        const mesh = new THREE.InstancedMesh(fraction === 1 ? geometry : await distantGeometry(geometry, fraction), source!.material, places.length);
        mesh.name = name + (fraction < 1 ? '-lejos' : '');
        mesh.userData.base = source!.matrixWorld.clone();
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        this.models.add(mesh);
        return mesh;
      };
      const bounds = new THREE.Box3().setFromObject(near);
      if (far) bounds.expandByObject(far);
      this.flocks.push({
        places: places.map(placeMatrix).map((matrix) => ({ matrix, bounds: bounds.clone().applyMatrix4(matrix) })),
        near: await spread(near, 1), far: await spread(far ?? near, far ? 0.55 : 0.12),
        detail: vehicle ? undefined : 9,
        range: vehicle || name === 'calavera-cubica' || name === 'generador' ? undefined : PROP_REACH,
      });
      return true;
    };
    const kit = async (name: KitName) => {
      const path = '../art/models/' + name + '/' + name;
      const [near, far] = await Promise.all([get(path + '.glb'), get(path + '-lejos.glb')]);
      done();
      done();
      if (!near && !far) return;
      const cloth = [near, far].map((model) => model && takeStillFlag(model)).find(Boolean);
      const high = await unpackKit((near ?? far)!, this.scene.finish?.kind);
      const low = far && near ? await unpackKit(far, this.scene.finish?.kind) : high;
      const groups = Map.groupBy(this.map.kits[name], (f) => f.name);
      if (![...groups.keys()].every((key) => high.has(key) && low.has(key))) return;
      for (const [key, list] of groups) this.addFixtures(key, list, high.get(key)!, low.get(key)!);
      const pole = groups.get('bandera')?.[0];
      if (cloth && pole) {
        this.flag = new Flag(cloth, pole.x, pole.z);
        this.light(this.flag.material);
        this.models.add(this.flag);
      }
      const part = this.parts.get(name);
      if (part) part.replaced = true;
    };
    const { vehicles, props } = this.map;
    const named = (list: Placement[]) => Map.groupBy(list, ({ name }) => name);
    const [cars, , skull] = await Promise.all([
      Promise.all([...named(vehicles)].map(([name, places]) => flock(name, places, true))),
      Promise.all((Object.keys(LANDMARKS) as BuildingName[]).map(building)),
      flock('calavera-cubica', props.filter(({ name }) => name === 'calavera-cubica'), false),
      this.scene.finish?.load().catch((error) => console.warn('Could not load the bounced light', error)),
      ...(Object.keys(this.map.kits) as KitName[]).map(kit),
      ...[...named(props.filter(({ name }) => name !== 'calavera-cubica'))].map(([name, places]) => flock(name, places, false)),
    ]);
    this.parts.get('vehiculos')!.replaced = cars.every(Boolean);
    this.parts.get('ofrenda')!.replaced = skull;
    this.addShadows();
    this.scene.initialize = (renderer) => {
      this.scene.initialize = undefined;
      if (renderer.extensions.has('WEBGL_multi_draw')) this.batchFixtures();
      for (const texture of textures(this.models)) renderer.initTexture(texture);
      renderer.initTexture(this.field);
    };
    if (this.preview) {
      const { renderer, camera } = this.preview;
      await renderer.compileAsync(this.scene, camera);
      this.preview = undefined;
    }
    MeshoptDecoder.useWorkers(2);
    this.ready = true;
    this.seen.setX(Infinity);
    this.setAerial(this.aerial);
  }

  static fileCount({ vehicles, props, kits }: ZocaloMap): number {
    const kinds = (list: Placement[]) => new Set(list.map(({ name }) => name)).size;
    return Object.keys(LANDMARKS).length + INITIAL.size + kinds(vehicles) * 2 + kinds(props) + Object.keys(kits).length * 2;
  }

  setAerial(aerial: boolean): void {
    this.aerial = aerial;
    this.models.visible = this.ready && !aerial;
    this.scene.fog = aerial ? null : this.fog;
    this.moon.shadow.intensity = aerial ? 0 : 1;
    for (const { roof, structure, replaced } of this.parts.values()) {
      structure.visible = aerial || !this.ready || !replaced;
      roof.visible = !aerial && (!this.ready || !replaced);
    }
  }

  update(eye: THREE.Vector3, zoom = 1, seconds = 0): void {
    // The cloth rests while no view, including the puddle mirror, can see it.
    if (this.flagSeen) this.flag?.update(seconds);
    this.flagSeen = false;
    const { shadow } = QUALITY[this.quality];
    if (shadow) {
      // It moves in steps of eight shadow map texels so the edges do not shimmer.
      const grain = (SHADOW_REACH * 2) / shadow * 8;
      const x = Math.round(eye.x / grain) * grain;
      const z = Math.round(eye.z / grain) * grain;
      this.moon.target.position.set(x, 0, z);
      this.moon.position.copy(MOON).add(this.moon.target.position);
    } else this.moon.position.copy(MOON);

    this.zoom = zoom;
    if (this.aerial || eye.distanceToSquared(this.seen) < 0.0025) return;
    this.seen.copy(eye);

    // Keep the nearest lights and the distance to the next one. Fade
    // each light to zero at that boundary so a swap does not flash on screen.
    const { distances, closest } = this;
    const count = this.lamps.length;
    distances.fill(Infinity);
    for (const lamp of this.sources) {
      const d = (lamp[0] - eye.x) ** 2 + 4 * (lamp[1] - eye.y) ** 2 + (lamp[2] - eye.z) ** 2;
      if (d >= distances[count]) continue;
      let i = count;
      while (i > 0 && d < distances[i - 1]) {
        distances[i] = distances[i - 1];
        closest[i] = closest[i - 1];
        i--;
      }
      distances[i] = d;
      closest[i] = lamp;
    }
    const limit = Math.sqrt(distances[count]);
    this.lamps.forEach((light, i) => {
      const [x, y, z] = closest[i];
      const { 3: color = WARM, 4: power = 26 } = closest[i];
      const distance = Math.sqrt(distances[i]);
      light.position.set(x, y, z);
      light.color.set(color);
      light.intensity = power * Math.max(0, 1 - distance / LAMP_REACH) * THREE.MathUtils.smoothstep(limit - distance, 0, 1.6);
    });
  }

  private light(material: THREE.Material | THREE.Material[], wet = false): void {
    if (!(material instanceof THREE.MeshStandardMaterial) || this.shaded.has(material)) return;
    this.shaded.add(material);
    nightMaterial(material, this.field, wet, this.scene.finish !== undefined);
    this.scene.finish?.refine(material, wet);
  }

  private addFixtures(name: string, list: Fixture[], high: THREE.Mesh, low: THREE.Mesh): void {
    const make = (source: THREE.Mesh, suffix: string) => {
      this.light(source.material, name === 'piso' || name === 'asfalto' || name === 'aceras');
      const mesh = new THREE.InstancedMesh(source.geometry, source.material, list.length);
      mesh.name = name + suffix;
      mesh.userData.base = source.matrixWorld;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.models.add(mesh);
      return mesh;
    };
    const bounds = new THREE.Box3();
    for (const { geometry, matrixWorld } of [high, low]) {
      geometry.computeBoundingBox();
      bounds.union(geometry.boundingBox!.clone().applyMatrix4(matrixWorld));
    }
    const places = list.map(({ x, y = 0, z, yaw = 0, scale }) => {
      const matrix = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
      if (scale) matrix.scale(new THREE.Vector3(...scale));
      return { matrix, bounds: bounds.clone().applyMatrix4(matrix) };
    });
    this.flocks.push({ places, detail: list[0].detail, near: make(high, ''), far: make(low, '-lejos') });
  }

  // Each kit LOD already shares one texture atlas. Group its compatible
  // geometry into one multi-draw, keeping individual transforms, visibility
  // and detail selection. Normal-mapped paving keeps its own material.
  private batchFixtures(): void {
    const levels = ['near', 'far'] as const;
    const sources = this.flocks.flatMap((flock) => levels.flatMap((level) => {
      const mesh = flock[level];
      if (!(mesh instanceof THREE.InstancedMesh) || !mesh.geometry.hasAttribute('tile')) return [];
      if (!(mesh.material instanceof THREE.MeshStandardMaterial) || !mesh.material.map) return [];
      return [{ mesh, flock, level, material: mesh.material }];
    }));
    for (const [, kit] of Map.groupBy(sources, ({ material }) => material.map)) {
      if (kit.length < 2) continue;
      const count = kit.reduce((n, { flock }) => n + flock.places.length, 0);
      const vertices = kit.reduce((n, { mesh }) => n + mesh.geometry.attributes.position.count, 0);
      const indices = kit.reduce((n, { mesh }) => n + mesh.geometry.index!.count, 0);
      // A kit may mix cloth cutouts and solid props. Each face still has
      // its own alpha threshold, including zero on solid surfaces.
      const { material } = kit.find(({ material }) => material.defines?.MASKED_ATLAS) ?? kit[0];
      const batch = new THREE.BatchedMesh(count, vertices, indices, material);
      batch.name = 'Shared atlas / ' + kit[0].mesh.name;
      batch.frustumCulled = batch.perObjectFrustumCulled = batch.sortObjects = false;
      batch.receiveShadow = true;
      for (const { mesh, flock, level } of kit) {
        const geometry = batch.addGeometry(mesh.geometry);
        const ids = flock.places.map(({ matrix }) => {
          const id = batch.addInstance(geometry);
          batch.setMatrixAt(id, this.instance.multiplyMatrices(matrix, mesh.userData.base));
          batch.setVisibleAt(id, false);
          return id;
        });
        flock[level] = { batch, ids };
        mesh.removeFromParent();
        mesh.dispose();
        mesh.geometry.dispose();
      }
      this.models.add(batch);
    }
  }

  // Use the solid map volumes for moon shadows. Openings stay open and the
  // high-detail facade, stall contents and vehicle interiors cost no shadow pass.
  private addShadows(): void {
    if (!this.moon.castShadow) return;
    const boxes = this.map.boxes.filter((b) => b.solid && this.parts.get(b.part)?.replaced && b.height > 0.2);
    const shade = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const proxy = new THREE.InstancedMesh(new THREE.BoxGeometry(), shade, boxes.length);
    const unit = new THREE.Box3(new THREE.Vector3(-0.5, -0.5, -0.5), new THREE.Vector3(0.5, 0.5, 0.5));
    const casters = boxes.map((box) => {
      const matrix = new THREE.Matrix4().makeRotationY(box.yaw).scale(new THREE.Vector3(box.width, box.height, box.depth));
      matrix.setPosition(box.x, box.y, box.z);
      return { matrix, bounds: unit.clone().applyMatrix4(matrix) };
    });
    // An off-screen building may still cast a visible shadow. Test the
    // moon's own projection, and only rebuild when its snapped center moves.
    const center = new THREE.Vector3(Infinity, 0, 0);
    this.updateShadows = () => {
      if (center.equals(this.moon.target.position)) return;
      center.copy(this.moon.target.position);
      this.moon.shadow.updateMatrices(this.moon);
      const frustum = this.moon.shadow.getFrustum();
      proxy.count = 0;
      for (const { bounds, matrix } of casters) {
        if (frustum.intersectsBox(bounds)) proxy.setMatrixAt(proxy.count++, matrix);
      }
      proxy.instanceMatrix.needsUpdate = true;
    };
    proxy.frustumCulled = false;
    proxy.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    proxy.name = 'Moon shadow geometry';
    proxy.castShadow = true;
    this.models.add(proxy);
  }

  // Keep the distant LOD visible while the close-up is built. Only one job
  // spends the 2 ms CPU budget on atlas tiles, vertices and bounds at a time.
  private queueDetail(building: Building, renderer: THREE.WebGLRenderer, camera: THREE.Camera): void {
    const read = building.detail!;
    building.detail = undefined;
    this.detailQueue = this.detailQueue.then(async () => {
      let deadline = 0;
      const near = await read(async () => {
        if (performance.now() < deadline) return;
        await nextFrame();
        deadline = performance.now() + 2;
      });
      if (!near) return;
      await nextFrame();
      await renderer.compileAsync(near.model, camera, this.scene);
      for (const texture of textures(near.model)) {
        await nextFrame();
        await upload(renderer, texture);
      }
      await nextFrame();
      this.models.add(near.model);
      building.bounds.expandByObject(near.model);
      building.near = near;
    }).catch((error) => console.warn('Could not prepare building detail', error));
  }

  // This hook runs after the camera matrices have been updated, including on
  // turns in place. Only visible instances are sent to the colour pass.
  private prepare(camera: THREE.Camera, renderer: THREE.WebGLRenderer): void {
    const views = this.scene.views ?? [camera];
    if (this.aerial || camera !== views[0]) return;
    this.updateShadows?.();
    const eye = camera.position;
    const reach = QUALITY[this.quality].near * this.zoom;
    const frusta = views.map(({ projectionMatrix, matrixWorldInverse }, i) =>
      this.frusta[i].setFromProjectionMatrix(this.clip.multiplyMatrices(projectionMatrix, matrixWorldInverse)));
    this.occlusion.update(eye);
    const visible = (b: THREE.Box3) => frusta.some((frustum) => frustum.intersectsBox(b)) && !this.occlusion.hidden(b);
    if (this.flag) {
      this.flag.visible = visible(this.flag.bounds);
      this.flagSeen ||= this.flag.visible;
    }
    for (const building of this.buildings) {
      const { areas, bounds, near, far } = building;
      let distance = Infinity;
      for (const rect of areas) distance = Math.min(distance, distanceTo(rect, eye.x, eye.z));
      const show = visible(bounds);
      // About one second of lead at a jog. Include the facade behind the
      // starting camera, but skip buildings across the plaza during preview.
      if (building.detail && (show || distance < 22) && distance < reach + 4) {
        this.queueDetail(building, renderer, camera);
      }
      const detail = near !== undefined && distance < reach;
      far.model.visible = show && !detail;
      if (near) near.model.visible = show && detail;
      if (show) (detail ? near : far).clip(frusta);
    }
    for (const { places, near, far, detail, range } of this.flocks) {
      const limit = range ? range * this.zoom : Infinity;
      const cutoff = detail ? Math.min(reach, detail * this.zoom) : reach;
      if (near instanceof THREE.InstancedMesh) near.count = 0;
      if (far instanceof THREE.InstancedMesh) far.count = 0;
      for (let i = 0; i < places.length; i++) {
        const place = places[i];
        const previous = place.mesh;
        const distance = visible(place.bounds) ? place.bounds.distanceToPoint(eye) : Infinity;
        const next = distance >= limit ? undefined : distance < cutoff ? near : far;
        if (previous !== next) {
          if (previous && 'batch' in previous) previous.batch.setVisibleAt(previous.ids[i], false);
          if (next && 'batch' in next) next.batch.setVisibleAt(next.ids[i], true);
          place.mesh = next;
        }
        if (!(next instanceof THREE.InstancedMesh)) continue;
        const slot = next.count++;
        if (next === previous && slot === place.slot) continue;
        place.slot = slot;
        next.setMatrixAt(slot, this.instance.multiplyMatrices(place.matrix, next.userData.base));
        next.instanceMatrix.needsUpdate = true;
      }
      if (near instanceof THREE.InstancedMesh) near.visible = near.count > 0;
      if (far instanceof THREE.InstancedMesh) far.visible = far.count > 0;
    }
  }

  private zoom = 1;
}

export function createRenderer(quality: Quality): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: quality !== 'Baja', powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = QUALITY[quality].shadow > 0;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const compile = renderer.compileAsync.bind(renderer);
  renderer.compileAsync = (object, camera, scene) => {
    if (object instanceof MapScene) object.initialize?.(renderer);
    return compile(object, camera, scene);
  };
  // Shadow-only meshes (including character stand-ins) write neither colour
  // nor depth in the main pass. Their actual depth pass still runs as usual.
  const submit = renderer.renderBufferDirect.bind(renderer);
  renderer.renderBufferDirect = (camera, scene, geometry, material, object, group) => {
    if (material.colorWrite || material.depthWrite || material.stencilWrite) {
      submit(camera, scene, geometry, material, object, group);
    }
  };
  return renderer;
}
