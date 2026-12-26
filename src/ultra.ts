import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BOUNCE_SHARE, bounceUniforms, loadBounce } from './bounce';
import type { Box } from './geometry';
import type { MapScene } from './mundo';
import type { View } from './vista';

const CURB = 0.15;
const MIRROR_SCALE = 0.6;
const AO_SCALE = 0.5;

const BLACK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
BLACK.needsUpdate = true;

const shared = {
  mirrorMap: { value: BLACK as THREE.Texture },
  mirrorMatrix: { value: new THREE.Matrix4() },
  mirrorHeight: { value: 0.15 },
  mirrorPower: { value: 0 },
};

const NOISE = /* glsl */ `
float hash21(vec2 p) {
  uint n = uint(int(floor(p.x + 0.5))) * 1597334673u ^ uint(int(floor(p.y + 0.5))) * 3812015801u;
  n = (n ^ (n >> 15)) * 2246822519u;
  n = (n ^ (n >> 13)) * 3266489917u;
  return float((n ^ (n >> 16)) & 0xffffffu) / 16777215.0;
}
float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
  float sum = 0.0;
  float size = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += valueNoise(p) * size;
    p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.03 + 17.1;
    size *= 0.5;
  }
  return sum;
}`;

const MIRROR = /* glsl */ `
uniform sampler2D mirrorMap;
uniform mat4 mirrorMatrix;
uniform float mirrorHeight;
uniform float mirrorPower;
vec3 mirrorLight(vec3 place, vec3 bump, float rough) {
  vec4 spot = mirrorMatrix * vec4(place, 1.0);
  vec2 uv = spot.xy / spot.w + bump.xz * vec2(0.05, 0.1);
  float level = rough * 7.0;
  float reach = 0.006 + rough * 0.09;
  vec3 sum = textureLod(mirrorMap, uv, level).rgb * 0.28;
  sum += textureLod(mirrorMap, uv + vec2(0.0, reach * 0.4), level).rgb * 0.2;
  sum += textureLod(mirrorMap, uv - vec2(0.0, reach * 0.4), level).rgb * 0.2;
  sum += textureLod(mirrorMap, uv + vec2(0.0, reach), level + 0.7).rgb * 0.16;
  sum += textureLod(mirrorMap, uv - vec2(0.0, reach), level + 0.7).rgb * 0.16;
  float near = 1.0 - smoothstep(0.2, 0.45, abs(place.y - mirrorHeight));
  return min(sum, vec3(12.0)) * near * mirrorPower;
}`;

type Patch = { pars?: string; color?: string; bump?: string; light?: string; joined?: boolean };

function patch(material: THREE.Material, key: string, { pars = '', color = '', bump = '', light = '', joined = false }: Patch): void {
  const compile = material.onBeforeCompile.bind(material);
  const fullKey = `${material.customProgramCacheKey()}/${key}`;
  material.customProgramCacheKey = () => fullKey;
  material.needsUpdate = true;
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    Object.assign(shader.uniforms, shared, bounceUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vPlace;\n${joined ? 'attribute float kind;\nvarying float vKind;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 placeAt = vec4(transformed, 1.0);
        #ifdef USE_BATCHING
          placeAt = batchingMatrix * placeAt;
        #endif
        #ifdef USE_INSTANCING
          placeAt = instanceMatrix * placeAt;
        #endif
        vPlace = (modelMatrix * placeAt).xyz;
        ${joined ? 'vKind = kind;' : ''}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlace;
        ${joined ? 'varying float vKind;' : ''}
        float wetness = 0.0;
        vec3 bent = vec3(0.0);
        ${NOISE}
        ${BOUNCE_SHARE}
        uniform sampler2D detailMap;
        ${pars}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${joined ? '' : bump}`)
      .replace('#include <lights_physical_fragment>', `${joined ? bump + SOFT_GLOW : ''}\n#include <lights_physical_fragment>`)
      .replace('#include <opaque_fragment>', `${light}\n#include <opaque_fragment>`);
  };
}

const GLOW = 1.7;
const SOFT_GLOW = /* glsl */ `
  totalEmissiveRadiance *= 1.6 / (1.0 + max(max(totalEmissiveRadiance.r, totalEmissiveRadiance.g), totalEmissiveRadiance.b) * 0.13);`;
const PLAIN = 0;
const STONE = 1;
const FLOOR = 2;

const kindOf = (name: string) =>
  /Losa|Mármol|Agua|^Wet/.test(name) ? FLOOR
    : /Cantera|Caliza|Estuco|Tezontle|Portada|Azotea|[Mm]asonry|[Bb]asalt|[Ll]imestone|[Ss]tone|plaster/.test(name) ? STONE
      : PLAIN;

const REFLECT = /* glsl */ `
  if (wetness > 0.0) {
    float grazing = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);
    outgoingLight -= reflectedLight.indirectSpecular * wetness * 0.85 * mirrorPower;
    outgoingLight += mirrorLight(vPlace, bent, roughnessFactor) * mix(0.32, 1.15, grazing) * wetness;
  }`;

const WET = /* glsl */ `
  {
    float pool = smoothstep(0.45, 0.62, cloud(vPlace.xz * 0.3 + 2.0));
    vec3 facing = inverseTransformDirection(normal, viewMatrix);
    bent = (facing - vec3(0, 1, 0)) * mix(0.5, 0.12, pool);
    wetness = smoothstep(0.7, 0.9, facing.y) * mix(0.6, 1.0, pool);
    roughnessFactor = mix(roughnessFactor, mix(min(roughnessFactor, 0.34), 0.08, pool), wetness);
  }`;

const GRIT = /* glsl */ `
  float grit(vec2 p) { return cloud(p * 14.0) * 0.012 + cloud(p * 47.0) * 0.004; }`;

const FACE = /* glsl */ `
  vec3 placeX = dFdx(vPlace);
  vec3 placeY = dFdy(vPlace);
  vec3 side = abs(normalize(cross(placeX, placeY)));
  bool level = side.y > 0.6;
  bool east = side.x > side.z;
  vec2 flatAt = level ? vPlace.xz : east ? vPlace.zy : vPlace.xy;
  vec2 flatX = level ? placeX.xz : east ? placeX.zy : placeX.xy;
  vec2 flatY = level ? placeY.xz : east ? placeY.zy : placeY.xy;
  float gap = max(0.004, max(fwidth(flatAt.x), fwidth(flatAt.y)));
  float damp = 0.0;
  float rich = bounceShare(vPlace);
  vec3 scan = vec3(0.5);
  float broad = 0.5;
  if (rich > 0.0) {
    scan = textureGrad(detailMap, flatAt * 0.45, flatX * 0.45, flatY * 0.45).rgb;
    broad = textureGrad(detailMap, flatAt.yx * 0.13 + 0.37, flatX.yx * 0.13, flatY.yx * 0.13).b;
  }
  vec3 across = level || !east ? vec3(1, 0, 0) : vec3(0, 0, 1);
  vec3 along = level ? vec3(0, 0, 1) : vec3(0, 1, 0);`;

const STAIN = /* glsl */ `
  if (rich < 1.0) {
    diffuseColor.rgb *= mix(0.78 + 0.45 * cloud(flatAt * 1.3), 1.0, rich);
    damp = (1.0 - smoothstep(0.1, 1.4, vPlace.y - 0.15 + cloud(flatAt) * 0.7)) * (1.0 - rich);
  }
  if (rich > 0.0) {
    diffuseColor.rgb *= mix(1.0, mix(0.72, 1.32, broad) * mix(0.68, 1.36, scan.b), rich);
    damp += (1.0 - smoothstep(0.1, 1.4, vPlace.y - 0.15 + broad * 0.8)) * rich;
  }
  diffuseColor.rgb *= 1.0 - 0.35 * damp;`;

const ROUGH = /* glsl */ `
  {
    float distant = 1.0 - smoothstep(0.01, 0.06, gap);
    if (distant > 0.0 && rich < 1.0) {
      float base = grit(flatAt);
      float dx = (grit(flatAt + vec2(gap, 0.0)) - base) / gap;
      float dy = (grit(flatAt + vec2(0.0, gap)) - base) / gap;
      normal = normalize(normal - (viewMatrix * vec4(across * dx + along * dy, 0.0)).xyz * distant * (1.0 - rich));
    }
    vec2 lean = (scan.xy - 0.5) * 6.5 * rich;
    normal = normalize(normal + (viewMatrix * vec4(across * lean.x + along * lean.y, 0.0)).xyz);
    roughnessFactor = clamp(roughnessFactor - 0.3 * damp + (scan.b - 0.5) * 0.3 * rich, 0.1, 1.0);
  }`;

const POLISH = /* glsl */ `
  roughnessFactor = clamp(roughnessFactor + ((scan.b - 0.5) * 0.3 + (broad - 0.5) * 0.3) * rich, 0.12, 1.0);`;

const SCUFF = /* glsl */ `
  if (rich > 0.0) {
    float worn = smoothstep(0.42, 0.75, broad * 0.6 + scan.b * 0.4) * rich;
    wetness *= 1.0 - 0.55 * worn;
    roughnessFactor = min(1.0, roughnessFactor + 0.16 * worn);
    bent.xz += (scan.xy - 0.5) * 0.35 * rich;
  }`;

const RELIEF = /* glsl */ `
  if (rich > 0.0 && vTile.z > 0.0) {
    float depth = (1.0 - smoothstep(0.004, 0.014, gap)) * rich * 0.009 * (1.0 - 0.8 * metalnessFactor) * smoothstep(0.2, 0.5, roughnessFactor);
    if (depth > 0.0) {
      vec3 weigh = vec3(0.3, 0.59, 0.11);
      vec2 wideX = dx * 2.5;
      vec2 wideY = dy * 2.5;
      float here = dot(textureGrad(map, uv, wideX, wideY).rgb, weigh);
      float right = dot(textureGrad(map, vTile.xy + fract(vMapUv + dFdx(vMapUv)) * vTile.zw, wideX, wideY).rgb, weigh);
      float up = dot(textureGrad(map, vTile.xy + fract(vMapUv + dFdy(vMapUv)) * vTile.zw, wideX, wideY).rgb, weigh);
      vec3 alongX = dFdx(-vViewPosition);
      vec3 alongY = dFdy(-vViewPosition);
      vec3 first = cross(alongY, normal);
      vec3 second = cross(normal, alongX);
      float turn = dot(alongX, first) * faceDirection;
      vec3 slope = sign(turn) * ((right - here) * first + (up - here) * second) * depth;
      vec3 leaning = abs(turn) * normal - slope;
      float size = length(leaning);
      if (size > 1e-12) {
        vec3 bumped = leaning / size;
        float kept = dot(normal, bumped);
        roughnessFactor = min(1.0, roughnessFactor + 0.8 * (1.0 - kept));
        if (kept > 0.2) normal = bumped;
      }
    }
  }`;

const only = (kind: number, code: string) => `if (abs(vKind - ${kind.toFixed(1)}) < 0.5) { ${code} }`;

const done = new WeakSet<THREE.Material>();

function refineMaterial(material: THREE.Material, anisotropy: number, paving = false): void {
  if (done.has(material) || !(material instanceof THREE.MeshStandardMaterial)) return;
  done.add(material);
  for (const map of [material.map, material.normalMap, material.roughnessMap]) if (map) map.anisotropy = anisotropy;
  if (material.userData.atlas) {
    patch(material, 'ultra-atlas', {
      joined: true,
      pars: MIRROR + GRIT,
      color: FACE + only(STONE, STAIN),
      bump: RELIEF + only(FLOOR, WET + SCUFF) + only(STONE, ROUGH) + only(PLAIN, POLISH),
      light: REFLECT,
    });
    return;
  }
  if (material.emissive.r + material.emissive.g + material.emissive.b > 0) material.emissiveIntensity *= GLOW;
  const kind = paving ? FLOOR : kindOf(material.name);
  if (kind === FLOOR) patch(material, 'ultra-floor', { pars: MIRROR, color: FACE, bump: WET + SCUFF, light: REFLECT });
  if (kind === STONE) patch(material, 'ultra-stone', { pars: GRIT, color: FACE + STAIN, bump: ROUGH });
}

const FULL = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

const DEPTH = /* glsl */ `
uniform sampler2D depthMap;
uniform mat4 unproject;
vec3 viewAt(vec2 uv) {
  ivec2 size = textureSize(depthMap, 0);
  ivec2 texel = clamp(ivec2(floor(uv * vec2(size) + 0.25)), ivec2(0), size - 1);
  vec2 center = (vec2(texel) + 0.5) / vec2(size);
  vec4 spot = unproject * vec4(vec3(center, texelFetch(depthMap, texel, 0).r) * 2.0 - 1.0, 1.0);
  return spot.xyz / spot.w;
}`;

const quad = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string, toneMapped = false) =>
  new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: FULL, fragmentShader, depthTest: false, depthWrite: false, toneMapped }));

export class UltraView implements View {
  private readonly picture: THREE.WebGLRenderTarget;
  private readonly lit: THREE.WebGLRenderTarget;
  private readonly mirror: THREE.WebGLRenderTarget;
  private readonly shade: THREE.WebGLRenderTarget;
  private readonly soft: THREE.WebGLRenderTarget;
  private readonly floors: readonly Box[];
  private readonly lamps: readonly THREE.PointLight[];
  private readonly tints: readonly THREE.Color[];
  private readonly bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.34, 0.5, 1.1);
  private readonly mirrorCamera = new THREE.PerspectiveCamera();
  private readonly occlusion;
  private readonly smooth;
  private readonly copy;
  private readonly finish;
  private readonly unproject = new THREE.Matrix4();
  private readonly toWorld = new THREE.Matrix4();

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly scene: MapScene,
    boxes: readonly Box[],
  ) {
    this.floors = boxes.filter(({ outlined, solid, y, height }) => !outlined && solid && Math.abs(y + height / 2 - CURB) < 0.1);
    this.lamps = scene.children.filter((item) => item instanceof THREE.PointLight);
    this.tints = this.lamps.map(() => new THREE.Color(0));
    this.light();
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    scene.finish = { load: loadBounce, kind: kindOf, refine: (material, paving) => refineMaterial(material, anisotropy, paving) };
    const half = { type: THREE.HalfFloatType };
    this.picture = new THREE.WebGLRenderTarget(1, 1, { ...half, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) });
    const compile = renderer.compileAsync.bind(renderer);
    renderer.compileAsync = (...args) => {
      const target = renderer.getRenderTarget();
      renderer.setRenderTarget(this.picture);
      const compiled = compile(...args);
      renderer.setRenderTarget(target);
      return compiled;
    };
    this.lit = new THREE.WebGLRenderTarget(1, 1, { ...half, depthBuffer: false });
    this.mirror = new THREE.WebGLRenderTarget(1, 1, { ...half, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.shade = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    this.soft = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
    const depthMap = { value: this.picture.depthTexture };
    const unproject = { value: this.unproject };
    this.occlusion = quad({ depthMap, unproject, lens: { value: 1 }, aspect: { value: 1 } }, /* glsl */ `
      varying vec2 vUv;
      uniform float lens;
      uniform float aspect;
      ${DEPTH}
      void main() {
        vec3 at = viewAt(vUv);
        if (at.z < -90.0) { gl_FragColor = vec4(1.0); return; }
        vec2 pixel = 1.0 / vec2(textureSize(depthMap, 0));
        vec3 right = viewAt(vUv + vec2(pixel.x, 0.0)) - at;
        vec3 left = at - viewAt(vUv - vec2(pixel.x, 0.0));
        vec3 up = viewAt(vUv + vec2(0.0, pixel.y)) - at;
        vec3 down = at - viewAt(vUv - vec2(0.0, pixel.y));
        vec3 face = normalize(cross(abs(right.z) < abs(left.z) ? right : left, abs(up.z) < abs(down.z) ? up : down));
        float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
        float dark = 0.0;
        for (int i = 0; i < 20; i++) {
          float share = (float(i) + 0.5) / 20.0;
          float angle = float(i) * 2.39996 + turn;
          float radius = mix(0.05, 0.9, share * share);
          vec2 step2 = vec2(cos(angle) / aspect, sin(angle)) * min(0.25, radius * lens / -at.z);
          vec3 gap = viewAt(vUv + step2) - at;
          float far = dot(gap, gap);
          float rise = dot(gap, face) / sqrt(far + 1e-5);
          dark += max(0.0, rise - 0.08) / (1.0 + far * 1.6);
        }
        gl_FragColor = vec4(vec3(pow(clamp(1.0 - dark / 20.0 * 2.3, 0.0, 1.0), 1.4)), 1.0);
      }`);
    this.smooth = quad({ depthMap, unproject, shadeMap: { value: this.shade.texture } }, /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D shadeMap;
      ${DEPTH}
      void main() {
        vec2 pixel = 1.0 / vec2(textureSize(shadeMap, 0));
        float here = viewAt(vUv).z;
        float sum = 0.0;
        float total = 0.0;
        for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) {
          vec2 uv = vUv + vec2(x, y) * pixel;
          float weight = 1.0 / (0.02 + abs(viewAt(uv).z - here) / max(0.3, -here * 0.05));
          sum += texture2D(shadeMap, uv).r * weight;
          total += weight;
        }
        gl_FragColor = vec4(vec3(sum / total), 1.0);
      }`);
    this.copy = quad({ picture: { value: this.picture.texture } }, `varying vec2 vUv; uniform sampler2D picture; void main() { gl_FragColor = min(texture2D(picture, vUv), vec4(60.0)); }`);
    this.finish = quad({
      depthMap, unproject,
      picture: { value: this.lit.texture },
      shadeMap: { value: this.soft.texture },
      toWorld: { value: this.toWorld },
      eye: { value: new THREE.Vector3() },
      spots: { value: this.lamps.map(({ position }) => position) },
      tints: { value: this.tints },
      seconds: { value: 0 },
    }, /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D picture;
      uniform sampler2D shadeMap;
      uniform mat4 toWorld;
      uniform vec3 eye;
      uniform float seconds;
      uniform vec3 spots[${this.lamps.length}];
      uniform vec3 tints[${this.lamps.length}];
      ${NOISE}
      ${DEPTH}
      void main() {
        vec3 color = texture2D(picture, vUv).rgb;
        vec3 place = (toWorld * vec4(viewAt(vUv), 1.0)).xyz;
        vec3 way = place - eye;
        float reach = length(way);
        way /= reach;
        float away = min(reach, 110.0);
        color *= mix(texture2D(shadeMap, vUv).r, 1.0, smoothstep(50.0, 90.0, reach));
        float mist = 0.0;
        for (int i = 1; i <= 5; i++) {
          vec3 at = eye + way * away * float(i) / 5.0;
          mist += exp(-max(at.y, 0.0) * 0.42) * (0.35 + cloud(at.xz * 0.09 + seconds * 0.05));
        }
        mist = 1.0 - exp(-mist / 5.0 * away * 0.011);
        color = mix(color, vec3(0.035, 0.045, 0.085), mist * 0.6);
        vec3 air = vec3(0.0);
        for (int i = 0; i < ${this.lamps.length}; i++) {
          vec3 gap = eye - spots[i];
          float b = dot(way, gap);
          float h = sqrt(max(dot(gap, gap) - b * b, 0.0) + 0.6);
          air += tints[i] * (atan((away + b) / h) - atan(b / h)) / h;
        }
        color += air * 0.0007;
        vec2 rim = vUv - 0.5;
        color *= 1.0 - dot(rim, rim) * 0.55;
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722))), gl_FragColor.rgb, 1.1);
        #include <colorspace_fragment>
      }`, true);
  }

  private light(): void {
    const { renderer, scene } = this;
    renderer.toneMappingExposure *= 1.28;
    scene.environment = nightEnvironment(renderer);
    scene.environmentIntensity = 0.75;
    for (const item of scene.children) {
      if (item instanceof THREE.HemisphereLight) item.intensity *= 0.37;
      if (!(item instanceof THREE.DirectionalLight)) continue;
      item.intensity *= 0.83;
      item.shadow.radius = 2.5;
      item.shadow.normalBias = 0.03;
    }
  }

  ready(): void {
    const { renderer, scene } = this;
    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const hidden: THREE.Object3D[] = [];
    scene.traverse((item) => {
      if (!(item instanceof THREE.Mesh)) return;
      for (const material of [item.material].flat()) {
        refineMaterial(material, anisotropy);
      }
      if (item.visible) return;
      hidden.push(item);
      item.visible = true;
    });
    const camera = new THREE.PerspectiveCamera(100, 1, 0.1, 500);
    camera.position.set(100, 60, 85);
    for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      camera.lookAt(100 + x * 80, 0, 85 + z * 80);
      this.draw(camera);
    }
    for (const item of hidden) item.visible = false;
  }

  resize(): void {
    const { x: width, y: height } = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const size = (target: THREE.WebGLRenderTarget, scale: number) =>
      target.setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
    size(this.picture, 1);
    size(this.lit, 1);
    size(this.mirror, MIRROR_SCALE);
    size(this.shade, AO_SCALE);
    size(this.soft, AO_SCALE);
    this.bloom.setSize(width, height);
  }

  private floorAt({ x, z }: THREE.Vector3): number {
    return this.floors.some((box) => Math.abs(box.x - x) < box.width / 2 && Math.abs(box.z - z) < box.depth / 2) ? CURB : 0;
  }

  private reflect(camera: THREE.PerspectiveCamera): boolean {
    const { mirrorCamera, renderer, scene } = this;
    const floor = this.floorAt(camera.position);
    shared.mirrorPower.value = 0;
    if (camera.position.y <= floor) return false;
    const flip = new THREE.Matrix4().set(1, 0, 0, 0, 0, -1, 0, 2 * floor, 0, 0, 1, 0, 0, 0, 0, 1);
    const upright = new THREE.Matrix4().makeScale(1, -1, 1);
    mirrorCamera.position.copy(camera.position);
    mirrorCamera.matrixAutoUpdate = false;
    mirrorCamera.matrixWorldAutoUpdate = false;
    mirrorCamera.matrixWorld.copy(flip).multiply(camera.matrixWorld).multiply(upright);
    mirrorCamera.matrixWorldInverse.copy(mirrorCamera.matrixWorld).invert();
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
    shared.mirrorMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -floor + 0.02).applyMatrix4(mirrorCamera.matrixWorldInverse);
    const clip = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const { elements } = mirrorCamera.projectionMatrix;
    const corner = new THREE.Vector4(
      (Math.sign(clip.x) + elements[8]) / elements[0],
      (Math.sign(clip.y) + elements[9]) / elements[5],
      -1,
      (1 + elements[10]) / elements[14],
    );
    clip.multiplyScalar(2 / clip.dot(corner));
    elements[2] = clip.x;
    elements[6] = clip.y;
    elements[10] = clip.z + 1;
    elements[14] = clip.w;
    mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();
    shared.mirrorMap.value = BLACK;
    scene.views = [mirrorCamera, camera];
    renderer.setRenderTarget(this.mirror);
    renderer.clear();
    renderer.render(scene, mirrorCamera);
    shared.mirrorMap.value = this.mirror.texture;
    shared.mirrorPower.value = 1;
    shared.mirrorHeight.value = floor;
    return true;
  }

  draw(camera: THREE.PerspectiveCamera): void {
    const { renderer, scene } = this;
    scene.views = undefined;
    if (!scene.fog) {
      shared.mirrorPower.value = 0;
      renderer.render(scene, camera);
      return;
    }
    this.lamps.forEach(({ color, intensity }, i) => this.tints[i].copy(color).multiplyScalar(intensity));
    camera.updateMatrixWorld();
    const { autoUpdate } = renderer.shadowMap;
    const reflected = this.reflect(camera);
    renderer.shadowMap.autoUpdate = autoUpdate && !reflected;
    renderer.setRenderTarget(this.picture);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.shadowMap.autoUpdate = autoUpdate;

    this.unproject.copy(camera.projectionMatrixInverse);
    this.toWorld.copy(camera.matrixWorld);
    const ao = (this.occlusion.material as THREE.ShaderMaterial).uniforms;
    ao.lens.value = camera.projectionMatrix.elements[5] / 2;
    ao.aspect.value = camera.aspect;
    renderer.setRenderTarget(this.shade);
    this.occlusion.render(renderer);
    renderer.setRenderTarget(this.soft);
    this.smooth.render(renderer);
    renderer.setRenderTarget(this.lit);
    this.copy.render(renderer);
    this.bloom.render(renderer, this.soft, this.lit, 0, false);
    const { eye, seconds: clock } = (this.finish.material as THREE.ShaderMaterial).uniforms;
    eye.value.copy(camera.position);
    clock.value = performance.now() / 1000;
    renderer.setRenderTarget(null);
    this.finish.render(renderer);
  }
}

function nightEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  const add = (color: number, power: number, [x, y, z]: readonly number[], [w, h]: readonly number[]) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
  };
  scene.background = new THREE.Color(0x1a2747);
  add(0x07080c, 1, [0, -6, 0], [60, 60]);
  add(0xc4d4ff, 7, [-9, 13, 8], [4, 4]);
  for (const [x, z, color] of [[-12, 0, 0xffa050], [12, 3, 0xff2f95], [2, -12, 0xffa050], [-5, 12, 0x28d8ff], [9, -9, 0x28d8ff], [-9, -8, 0xff2f95]]) {
    add(color, 2.6, [x, 0.8, z], [7, 0.9]);
  }
  const maker = new THREE.PMREMGenerator(renderer);
  const { texture } = maker.fromScene(scene, 0.03);
  maker.dispose();
  return texture;
}
