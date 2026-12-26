import * as THREE from 'three';

const PUFFS = 90;
const CLOUDS = 6;
const LIMIT = PUFFS * CLOUDS;

interface Puff {
  way: THREE.Vector3;
  reach: number;
  size: number;
  seed: number;
  turn: number;
  drift: number;
}

export interface SmokeState {
  id: number;
  center: readonly [number, number, number];
  share: number;
  density: number;
  age: number;
}

type Probe = (from: THREE.Vector3, way: THREE.Vector3, limit: number) => number;

export class Smoke {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly place = new THREE.InstancedBufferAttribute(new Float32Array(LIMIT * 4), 4);
  private readonly look = new THREE.InstancedBufferAttribute(new Float32Array(LIMIT * 4), 4);
  private readonly clouds = new Map<number, Puff[]>();

  constructor(
    private readonly radius: number,
    private readonly probe: Probe,
  ) {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    geometry.setAttribute('place', this.place.setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('look', this.look.setUsage(THREE.DynamicDrawUsage));
    geometry.instanceCount = 0;
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute vec4 place;
        attribute vec4 look;
        varying vec2 vPlace;
        varying vec4 vLook;
        varying float vNear;
        void main() {
          vec4 view = viewMatrix * vec4(place.xyz, 1.0);
          float c = cos(look.y);
          float s = sin(look.y);
          view.xy += mat2(c, s, -s, c) * position.xy * place.w;
          vPlace = position.xy;
          vLook = look;
          vNear = smoothstep(0.25, 1.6, -view.z);
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `
        varying vec2 vPlace;
        varying vec4 vLook;
        varying float vNear;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        void main() {
          float far = length(vPlace);
          if (far > 1.0) discard;
          vec2 p = vPlace * 1.9 + vLook.x * 17.0;
          float cloud = noise(p) * 0.55 + noise(p * 2.1 + 4.0) * 0.3 + noise(p * 4.3) * 0.15;
          float body = 1.0 - smoothstep(0.12, 0.98, far + (cloud - 0.5) * 0.55);
          float c = cos(vLook.y);
          float s = sin(vLook.y);
          float up = (mat2(c, s, -s, c) * vPlace).y;
          vec3 shade = mix(vec3(0.13, 0.11, 0.24), vec3(0.58, 0.5, 0.72), clamp(vLook.w * 0.62 + up * 0.22 + (cloud - 0.5) * 0.55, 0.0, 1.0));
          gl_FragColor = vec4(shade, body * vLook.z * vNear);
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
  }

  update(states: readonly SmokeState[], camera: THREE.Vector3): void {
    const alive = new Set(states.map(({ id }) => id));
    for (const id of this.clouds.keys()) if (!alive.has(id)) this.clouds.delete(id);
    const drawn: { x: number; y: number; z: number; size: number; seed: number; turn: number; alpha: number; light: number; far: number }[] = [];
    for (const { id, center, share, density, age } of states.slice(-CLOUDS)) {
      const puffs = this.clouds.get(id) ?? this.make(id, center);
      for (const { way, reach, size, seed, turn, drift } of puffs) {
        const spread = reach * share;
        const wave = Math.sin(age * 0.7 + seed * 6) * 0.12 * share;
        const x = center[0] + way.x * spread + wave;
        const y = center[1] + way.y * spread + wave * 0.6;
        const z = center[2] + way.z * spread - wave;
        drawn.push({
          x, y, z, seed,
          size: size * (0.35 + 0.65 * share),
          turn: turn + drift * age,
          alpha: density * 0.62,
          light: 0.35 + 0.65 * THREE.MathUtils.clamp((way.y * reach) / this.radius + 0.35, 0, 1),
          far: (x - camera.x) ** 2 + (y - camera.y) ** 2 + (z - camera.z) ** 2,
        });
      }
    }
    drawn.sort((a, b) => b.far - a.far);
    drawn.forEach(({ x, y, z, size, seed, turn, alpha, light }, i) => {
      this.place.setXYZW(i, x, y, z, size);
      this.look.setXYZW(i, seed, turn, alpha, light);
    });
    this.mesh.geometry.instanceCount = drawn.length;
    this.place.needsUpdate = this.look.needsUpdate = true;
  }

  private make(id: number, center: readonly [number, number, number]): Puff[] {
    const from = new THREE.Vector3(...center);
    const puffs = Array.from({ length: PUFFS }, (_, i): Puff => {
      const y = 1 - (2 * (i + 0.5)) / PUFFS;
      const turn = i * 2.39996;
      const flat = Math.sqrt(1 - y * y);
      const way = new THREE.Vector3(Math.cos(turn) * flat, y, Math.sin(turn) * flat);
      const size = 1.15 + Math.random() * 0.65;
      const wanted = this.radius * Math.cbrt(0.12 + 0.88 * Math.random()) - size * 0.35;
      const free = this.probe(from, way, wanted + size * 0.55) - size * 0.55;
      return { way, reach: Math.max(0.1, Math.min(wanted, free)), size, seed: Math.random(), turn: Math.random() * 6, drift: (Math.random() - 0.5) * 0.25 };
    });
    this.clouds.set(id, puffs);
    return puffs;
  }
}
