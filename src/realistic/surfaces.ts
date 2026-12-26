import * as THREE from 'three';
import { SUN_SHADE, sunUniforms } from './sun';

const FILES = import.meta.glob<string>('../../art/realistic/game/textures/*.webp', { query: '?url', import: 'default', eager: true });
const LIGHTS = import.meta.glob<string>('../../art/realistic/game/light-*.webp', { query: '?url', import: 'default', eager: true });

interface Finish {
  map: string;
  tint: readonly [number, number, number];
  bump?: number;
  rough?: number;
  metal?: number;
}

const TILES: Record<string, Finish> = {
  stone: { map: 'stone', tint: [1, 0.93, 0.84], bump: 1.3 },
  trim: { map: 'stone', tint: [1.05, 1, 0.92], bump: 1 },
  plaster: { map: 'plaster', tint: [0.92, 0.72, 0.62], bump: 1.4 },
  ochre: { map: 'ochre', tint: [0.95, 0.88, 0.78], bump: 1.2 },
  tezontle: { map: 'tezontle', tint: [2.3, 1.05, 0.88], bump: 1.4 },
  floor: { map: 'floor', tint: [1, 1, 1], bump: 0.7, rough: 0.72 },
  cobble: { map: 'cobble', tint: [0.72, 0.71, 0.7], bump: 1.2 },
  paving: { map: 'paving', tint: [1.15, 1.08, 1], bump: 1 },
  planks: { map: 'planks', tint: [0.55, 0.42, 0.34], bump: 1 },
  timber: { map: 'timber', tint: [0.75, 0.6, 0.5], bump: 1.2 },
  canvas: { map: 'canvas', tint: [1, 1, 1], bump: 0.6 },
  iron: { map: 'iron', tint: [0.05, 0.055, 0.06], bump: 0.6, rough: 0.6 },
  cream: { map: 'cream', tint: [1.25, 1.12, 0.92], bump: 1 },
  shutter: { map: 'iron', tint: [0.45, 0.6, 0.55], bump: 0.7, rough: 0.75, metal: 0 },
};

export const LEAFY = /leaves|fern|periwinkle|branches|potted_plant_04/;
export const uniforms = {
  ...sunUniforms,
  arcadeMap: { value: null as THREE.Texture | null },
  arcadeEye: { value: new THREE.Vector3(33, 1.9, 68) },
  mirrorMap: { value: null as THREE.Texture | null },
  mirrorMatrix: { value: new THREE.Matrix4() },
  mirrorPower: { value: 0 },
  glossPower: { value: 0 },
  seconds: { value: 0 },
};

const NOISE = /* glsl */ `
float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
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

const textures = new Map<string, Promise<THREE.Texture>>();
const loader = new THREE.TextureLoader();

function load(url: string, color: boolean, anisotropy: number): Promise<THREE.Texture> {
  let texture = textures.get(url);
  if (!texture) {
    texture = loader.loadAsync(url).then((map) => {
      map.flipY = false;
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      map.anisotropy = anisotropy;
      return map;
    });
    textures.set(url, texture);
  }
  return texture;
}

export async function lightMap(name: string): Promise<THREE.Texture> {
  const map = await load(LIGHTS[`../../art/realistic/game/light-${name}.webp`], true, 4);
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
  map.channel = 1;
  return map;
}

export async function tile(name: string, anisotropy: number): Promise<THREE.MeshStandardMaterial> {
  const { map, tint, bump = 1, rough = 1, metal = 0 } = TILES[name];
  const [diff, nor, arm] = await Promise.all((['diff', 'nor', 'arm'] as const).map((kind) =>
    load(FILES[`../../art/realistic/game/textures/${map}-${kind}.webp`], kind === 'diff', anisotropy)));
  const material = new THREE.MeshStandardMaterial({
    name, map: diff, normalMap: nor, roughnessMap: arm, aoMap: arm, vertexColors: true, roughness: rough, metalness: metal,
  });
  material.color.setRGB(...tint);
  material.normalScale.setScalar(bump);
  return material;
}

export const isTile = (name: string): boolean => Object.hasOwn(TILES, name);

function paperMask(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, 256, 224);
  for (let i = 0; i < 8; i++) {
    pen.beginPath();
    pen.arc(16 + i * 32, 222, 15, 0, Math.PI * 2);
    pen.fill();
  }
  pen.fillStyle = '#000';
  const dot = (x: number, y: number, rx: number, ry = rx, turn = 0) => {
    pen.beginPath();
    pen.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
    pen.fill();
  };
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    dot(128 + Math.cos(angle) * 40, 112 + Math.sin(angle) * 40, 17, 6, angle);
    dot(128 + Math.cos(angle + 0.26) * 70, 112 + Math.sin(angle + 0.26) * 70, 7);
  }
  dot(128, 112, 13);
  for (let i = 0; i < 8; i++) {
    dot(16 + i * 32, 20, 6, 9);
    dot(16 + i * 32, 206, 6);
    dot(16 + i * 32, 228, 5);
  }
  for (let i = 0; i < 5; i++) for (const x of [18, 238]) dot(x, 52 + i * 32, 7, 10, Math.PI / 4);
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false;
  map.anisotropy = 8;
  return map;
}
function poster(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 864;
  canvas.height = 1024;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#d9c7a0';
  pen.fillRect(0, 0, 864, 1024);
  pen.fillStyle = '#8c2f1c';
  pen.fillRect(36, 36, 792, 952);
  const petals = (x: number, y: number, size: number) => {
    for (let ring = 5; ring > 0; ring--) {
      pen.fillStyle = `hsl(${22 + ring * 4} 82% ${40 + (5 - ring) * 5}%)`;
      const count = 6 + ring * 4;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + ring;
        pen.beginPath();
        pen.ellipse(x + Math.cos(angle) * size * ring * 0.17, y + Math.sin(angle) * size * ring * 0.17, size * 0.19, size * 0.12, angle, 0, Math.PI * 2);
        pen.fill();
      }
    }
  };
  petals(432, 430, 270);
  petals(180, 690, 105);
  petals(690, 700, 120);
  pen.fillStyle = '#efdfba';
  pen.textAlign = 'center';
  pen.font = '700 118px Georgia, serif';
  pen.fillText('PORTALES', 432, 178, 720);
  pen.font = 'italic 62px Georgia, serif';
  pen.fillText('Café de olla', 432, 890);
  pen.font = '32px Georgia, serif';
  pen.fillText('ZÓCALO', 432, 948);
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
function chalk(board: THREE.Texture): THREE.Texture {
  const image = board.image as ImageBitmap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const pen = canvas.getContext('2d')!;
  pen.drawImage(image, 0, 0, 1024, 1024);
  pen.translate(256, 388);
  pen.rotate(Math.PI);
  pen.textAlign = 'center';
  const write = (text: string, y: number, size: number, color: string) => {
    pen.font = `${size}px "Comic Neue", "Segoe Print", "Bradley Hand", cursive`;
    for (let i = 0; i < 3; i++) {
      pen.fillStyle = color;
      pen.globalAlpha = 0.34;
      pen.fillText(text, Math.sin(i * 9) * 1.2, y + Math.cos(i * 7) * 1.2, 430);
    }
  };
  write('Café Portales', -262, 72, '#f7f1e2');
  write('Café de olla', -140, 54, '#f3d9a2');
  write('Chocolate', -52, 54, '#f7f1e2');
  write('Pan de muerto', 36, 54, '#f0a35f');
  write('Tamales', 124, 54, '#f7f1e2');
  write('Atole', 212, 54, '#a9d8c4');
  pen.globalAlpha = 0.5;
  pen.strokeStyle = '#f7f1e2';
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(-190, -222);
  pen.bezierCurveTo(-60, -206, 60, -234, 190, -218);
  pen.stroke();
  const map = new THREE.CanvasTexture(canvas);
  Object.assign(map, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 8, channel: board.channel, wrapS: board.wrapS, wrapT: board.wrapT });
  return map;
}
let paper: THREE.Texture | undefined;

export function special(material: THREE.MeshStandardMaterial): void {
  if (material.name === 'glass') {
    material.color.setRGB(0.02, 0.025, 0.025);
    Object.assign(material, { roughness: 0.03, metalness: 0, transparent: true, opacity: 0.12, depthWrite: false });
  } else if (material.name === 'pane') {
    material.color.setRGB(0.02, 0.022, 0.025);
    Object.assign(material, { roughness: 0.05, metalness: 0 });
  } else if (material.name.endsWith('chalkboard_01_board') && material.map) {
    material.map = chalk(material.map);
  } else if (material.name === 'poster') {
    material.color.set(0xffffff);
    Object.assign(material, { map: poster(), roughness: 0.6, metalness: 0 });
  } else if (material.name.startsWith('paper')) {
    paper ??= paperMask();
    Object.assign(material, { alphaMap: paper, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, metalness: 0, alphaToCoverage: true });
  } else if (LEAFY.test(material.name)) {
    Object.assign(material, { transparent: false, alphaTest: 0.4, side: THREE.DoubleSide, depthWrite: true, alphaToCoverage: true, metalness: 0 });
    if (material.name.includes('jacaranda')) Object.assign(material, { roughnessMap: null, metalnessMap: null, roughness: 0.7 });
  } else if (/glass/.test(material.name) && !/wine/.test(material.name)) {
    Object.assign(material, { transparent: true, depthWrite: false, opacity: 0.25, roughness: 0.08 });
  } else if (/bulb|_lamp$/.test(material.name)) {
    material.emissive.setRGB(1, 0.6, 0.28);
    material.emissiveIntensity = 14;
  }
}

interface Options {
  light: 'map' | 'vertex' | 'none';
  range: number;
}

export function relight(material: THREE.MeshStandardMaterial, { light, range }: Options): void {
  const { name } = material;
  const thin = LEAFY.test(name) || name.startsWith('paper') || name === 'canvas';
  const wet = name === 'cobble' ? 'WET' : name === 'floor' ? 'POLISHED' : 'DRY';
  if (light === 'map') material.lightMapIntensity = range * Math.PI;
  const sway = name.startsWith('paper') ? 'PAPER' : /jacaranda_tree_leaves/.test(name) ? 'LEAF' : 'STILL';
  material.customProgramCacheKey = () => [light, thin, wet, sway, isTile(name), range].join();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const defines = `#define ${wet}\n#define ${sway}\n${thin ? '#define THIN\n' : ''}${light === 'vertex' ? '#define BAKED\n' : ''}${isTile(name) ? '#define TILE\n' : ''}`;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${defines}
        varying vec3 vPlace;
        uniform float seconds;
        #ifdef BAKED
          attribute vec4 _light;
          varying vec3 vLight;
        #endif`)
      .replace('#include <project_vertex>', /* glsl */ `
        vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float unit = 1.0 / length(modelMatrix[0].xyz);
        #ifdef PAPER
          float loose = 1.0 - uv.y;
          transformed.x += unit * loose * loose * 0.09 * (sin(seconds * 1.7 + vPlace.z * 1.3 + vPlace.x) + 0.5 * sin(seconds * 3.9 + vPlace.z * 4.0));
        #endif
        #ifdef LEAF
          transformed += unit * 0.025 * vec3(sin(seconds * 1.1 + vPlace.x * 0.9), 0.5 * sin(seconds * 1.7 + vPlace.z), cos(seconds * 1.3 + vPlace.z * 0.8));
        #endif
        #ifdef BAKED
          vLight = _light.rgb * _light.rgb * ${(range * Math.PI).toFixed(4)};
        #endif
        #include <project_vertex>`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${defines}
        varying vec3 vPlace;
        #ifdef BAKED
          varying vec3 vLight;
        #endif
        uniform samplerCube arcadeMap;
        uniform vec3 arcadeEye;
        uniform sampler2D mirrorMap;
        uniform mat4 mirrorMatrix;
        uniform float mirrorPower;
        uniform float glossPower;
        ${SUN_SHADE}
        ${NOISE}
        float puddle;
        vec3 worldFace;`)
      .replace('#include <map_fragment>', /* glsl */ `
        #include <map_fragment>
        puddle = 0.0;
        worldFace = normalize(cross(dFdx(vPlace), dFdy(vPlace)));
        #ifdef TILE
          vec2 flat2 = abs(worldFace.y) > 0.6 ? vPlace.xz : vec2(vPlace.x + vPlace.z, vPlace.y);
          float broad = cloud(flat2 * 0.45 + 3.0);
          float stain = cloud(flat2 * vec2(2.4, abs(worldFace.y) > 0.6 ? 2.4 : 0.5) + 40.0);
          diffuseColor.rgb *= 0.78 + 0.46 * broad;
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.72, 0.68, 0.62), smoothstep(0.5, 0.78, stain) * 0.55);
          if (abs(worldFace.y) < 0.6) {
            float low = 1.0 - smoothstep(0.1, 0.55 + 0.5 * stain, vPlace.y);
            diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.46, 0.42), low * 0.75);
          }
        #endif
        #ifdef WET
          float hollow = cloud(vPlace.xz * 0.32 + 9.0) + 0.22 * cloud(vPlace.xz * 1.7);
          puddle = smoothstep(0.62, 0.72, hollow) * smoothstep(0.012, -0.006, vPlace.y);
          float damp = smoothstep(0.5, 0.68, hollow);
          diffuseColor.rgb *= mix(1.0, 0.5, max(damp * 0.8, puddle));
        #endif`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `
        #include <roughnessmap_fragment>
        #ifdef WET
          roughnessFactor = mix(roughnessFactor, 0.45, damp * 0.7);
          roughnessFactor = mix(roughnessFactor, 0.03, puddle);
        #endif
        #ifdef POLISHED
          roughnessFactor = clamp(roughnessFactor * (0.6 + 0.7 * broad), 0.12, 1.0);
        #endif`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `
        vec3 plainNormal = normal;
        #include <normal_fragment_maps>
        #ifdef WET
          normal = normalize(mix(normal, plainNormal, puddle * 0.97));
        #endif`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin
        .replace('getDirectionalLightInfo( directionalLight, directLight );', /* glsl */ `
          getDirectionalLightInfo( directionalLight, directLight );
          vec3 shadeFace = inverseTransformDirection(normalize(vNormal), viewMatrix);
          float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
          directLight.color *= sunShade(vPlace, dot(shadeFace, sunWay) < 0.0 ? -shadeFace : shadeFace, turn * 0.35);
          #ifdef THIN
            reflectedLight.directDiffuse += directLight.color * saturate(dot(-geometryNormal, directLight.direction)) * diffuseColor.rgb * vec3(0.75, 0.8, 0.45) * RECIPROCAL_PI;
          #endif`))
      .replace('#include <lights_fragment_maps>', /* glsl */ `
        #ifdef USE_LIGHTMAP
          vec3 baked = texture2D(lightMap, vLightMapUv).rgb * lightMapIntensity;
          irradiance += baked;
        #elif defined(BAKED)
          vec3 baked = vLight;
          irradiance += baked;
        #else
          vec3 baked = vec3(1.0);
        #endif
        vec3 way = reflect(-geometryViewDir, geometryNormal);
        way = inverseTransformDirection(normalize(mix(way, geometryNormal, pow4(material.roughness))), viewMatrix);
        float level = roughnessToMip(material.roughness);
        vec3 open = textureLod(envMap, way, level).rgb;
        vec3 at = vPlace;
        if (at.z > 88.0) at.z -= 46.0;
        vec3 low = vec3(29.9, 0.1, 45.9);
        vec3 high = vec3(36.1, 3.9, 84.1);
        float inside = smoothstep(36.6, 35.4, at.x) * step(29.0, at.x) * smoothstep(84.6, 83.6, at.z) * smoothstep(45.4, 46.4, at.z) * step(at.y, 3.9);
        if (inside > 0.0) {
          vec3 reach = (mix(low, high, step(0.0, way)) - at) / way;
          vec3 hit = at + way * max(0.0, min(reach.x, min(reach.y, reach.z)));
          open = mix(open, textureLod(arcadeMap, hit - arcadeEye, level).rgb, inside);
        }
        float bright = dot(baked, vec3(0.2126, 0.7152, 0.0722));
        float room = clamp(bright / mix(2.2, 0.55, inside), 0.0, 1.0);
        vec3 glossy = open * mix(room, 1.0, 0.12) * glossPower;
        #if defined(WET) || defined(POLISHED)
          vec4 seen = mirrorMatrix * vec4(vPlace, 1.0);
          vec3 ripple = inverseTransformDirection(geometryNormal, viewMatrix);
          #ifdef POLISHED
            float gloss = smoothstep(0.62, 0.2, material.roughness);
            float blur = clamp(material.roughness * 8.5, 0.0, 6.0);
          #else
            float gloss = puddle;
            float blur = 0.0;
          #endif
          vec2 spot = seen.xy / seen.w + ripple.xz * vec2(0.05, 0.12);
          vec3 image = vec3(0.0);
          for (int i = 0; i < 6; i++) {
            float s = (float(i) - 2.5) / 2.5;
            image += textureLod(mirrorMap, spot + vec2(0.0, s * blur * 0.0045), blur * 0.7).rgb;
          }
          glossy = mix(glossy, image / 6.0, gloss * mirrorPower);
        #endif
        radiance += glossy;`)
      .replace('#include <opaque_fragment>', `outgoingLight = min(outgoingLight, vec3(40.0));\n#include <opaque_fragment>`);
  };
}
