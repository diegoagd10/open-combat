import * as THREE from 'three';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { BOUNCE_END, BOUNCE_PARS, BOUNCE_START, bounceUniforms } from './bounce';
import type { Part, Rect } from './geometry';

export type VehicleName = 'auto' | 'taxi' | 'camion-caja' | 'camion-lona';
export type PropName = 'bateria' | 'carrete' | 'bascula' | 'calavera' | 'calavera-cubica' | 'generador';

export interface Placement {
  name: VehicleName | PropName;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

// Named nodes in the Blender kits. Each placement describes one instance
// relative to the node's authored origin, in map axes and metres.
export interface Fixture {
  name: string;
  x: number;
  z: number;
  y?: number;
  yaw?: number;
  scale?: [number, number, number];
  detail?: number;
}

export interface Bulk {
  from: number;
  to: number;
  half: number;
  top: number;
}

// Collisions measured on each model, along its X axis and without counting the mirrors.
export const VEHICLES: Record<VehicleName, readonly Bulk[]> = {
  auto: [{ from: -1.75, to: 0.7, half: 0.87, top: 1.8 }, { from: 0.7, to: 1.75, half: 0.86, top: 1.1 }],
  taxi: [
    { from: -2, to: -1.25, half: 0.95, top: 1.17 },
    { from: -1.25, to: 0.6, half: 0.96, top: 1.67 },
    { from: 0.6, to: 2, half: 0.96, top: 1.1 },
  ],
  'camion-caja': [{ from: -3.5, to: 1.5, half: 1.4, top: 3.6 }, { from: 1.5, to: 3.5, half: 1.24, top: 2.95 }],
  'camion-lona': [{ from: -5, to: 2.9, half: 1.41, top: 3.3 }, { from: 2.9, to: 5, half: 1.3, top: 2.95 }],
};

export type BuildingName = Extract<Part, 'monte-de-piedad' | 'hotel' | 'catedral' | 'sagrario' | 'palacio-nacional' | 'ayuntamiento' | 'edificio-gemelo' | 'portales'>;

// The models bring their own floor, so the sidewalk is cut out at these footprints.
export const FOOTPRINTS: Record<BuildingName, readonly Rect[]> = {
  'monte-de-piedad': [[0, 0, 36, 38]],
  hotel: [[0, 138, 36, 170]],
  catedral: [[66, 0, 112, 38], [65.2, 32, 66, 39.5], [66, 38, 73.2, 39.5], [104.8, 38, 112.8, 39.5], [112, 32, 112.8, 38]],
  sagrario: [[114, 8, 130, 38]],
  'palacio-nacional': [[150, 40, 200, 160]],
  ayuntamiento: [[52, 146, 88, 170]],
  'edificio-gemelo': [[104, 146, 132, 170]],
  portales: [[0, 46, 36, 84], [0, 92, 36, 130]],
};

type Tile = { x: number; y: number; width: number; height: number };
type StaticMesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;

// Pack repeated colour maps once per building. The border wraps each tile, so
// small mip levels can filter across the UV seam without picking up a neighbour.
async function atlasFor(meshes: StaticMesh[], pause?: () => Promise<void>) {
  const images = [...new Set(meshes.flatMap(({ material }) => material.map ? [material.map.image as ImageBitmap] : []))];
  images.sort((a, b) => b.height - a.height);
  const border = 12;
  const area = images.reduce((n, im) => n + (im.width + 2 * border) * (im.height + 2 * border), 0);
  const width = Math.max(1, ...images.map((im) => im.width + 2 * border), Math.ceil(Math.sqrt(area)));
  const tiles = new Map<ImageBitmap, Tile>();
  let x = 0;
  let y = 0;
  let row = 0;
  for (const im of images) {
    if (x + im.width + 2 * border > width) {
      x = 0;
      y += row;
      row = 0;
    }
    tiles.set(im, { x: x + border, y: y + border, width: im.width, height: im.height });
    x += im.width + 2 * border;
    row = Math.max(row, im.height + 2 * border);
  }
  // Rasterize a tile at a time. A full-size 2D canvas can pause the game
  // even on the first paint, before any pixels have reached the GPU.
  const height = Math.max(1, y + row);
  const pixels = new Uint8Array(width * height * 4);
  const canvas = document.createElement('canvas');
  const paint = canvas.getContext('2d', { willReadFrequently: true })!;
  for (const [image, tile] of tiles) {
    if (pause) await pause();
    const { x, y, width: w, height: h } = tile;
    canvas.width = w + 2 * border;
    canvas.height = h + 2 * border;
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) paint.drawImage(image, border + dx, border + dy);
    const { data } = paint.getImageData(0, 0, canvas.width, canvas.height);
    const stride = canvas.width * 4;
    for (let i = 0; i < canvas.height; i++) {
      pixels.set(data.subarray(i * stride, (i + 1) * stride), ((y - border + i) * width + x - border) * 4);
    }
  }
  const map = new THREE.DataTexture(pixels, width, height);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return { map, tiles };
}

// Outside a lamp's range, Three sets its incident light to zero. Avoid full
// PBR evaluation there. Keep the built-in attenuation and shadow functions.
const localLights = THREE.ShaderChunk.lights_fragment_begin.replace(
  'RE_Direct( directLight,', 'if (directLight.visible) RE_Direct( directLight,',
);

const shadedLights = localLights.replace(
  'getPointLightInfo( pointLight, geometryPosition, directLight );', '$&\ndirectLight.color *= lampShade;',
);

// Inject after the atlas has supplied the original material values. The
// volume is sampled in world space, also on scaled and rotated instances.
export function nightMaterial(material: THREE.MeshStandardMaterial, field: THREE.Data3DTexture, wet: boolean, bounce = false): void {
  const compile = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey() + (wet ? '/rain' : '/night') + (bounce ? '/bounce' : '');
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.uniforms.spill = { value: field };
    if (bounce) Object.assign(shader.uniforms, bounceUniforms);
    shader.fragmentShader = `
      ${bounce ? BOUNCE_PARS : ''}
      uniform highp sampler3D spill;
      vec4 lightAt(vec3 p) {
        vec3 size = vec3(textureSize(spill, 0));
        vec3 uv = (p.xzy * vec3(2., 2., 1.) + vec3(0., 0., 4.)) / size;
        vec2 border = min(p.xz, size.xy * 0.5 - p.xz);
        return texture(spill, uv) * (1. - smoothstep(0.86, 1., uv.z)) * smoothstep(-0.1, 0.32, min(border.x, border.y));
      }
    ` + shader.fragmentShader.replace('#include <lights_fragment_begin>', bounce ? BOUNCE_START + shadedLights : localLights)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>${bounce ? BOUNCE_END : ''}`).replace('#include <opaque_fragment>', `
      vec3 spot = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
      vec3 glow = lightAt(spot).rgb${bounce ? ' * (1.0 - bounced)' : ''};
      outgoingLight += vec3(0.005, 0.007, 0.014) + glow * (1.02 * diffuseColor.rgb + 0.028);
      ${wet ? `
        // Broken streaks on wet stone. Project the reflected ray through
        // the main band of shop lights, using the paving normal for ripples.
        vec3 n = (vec4(normal, 0.) * viewMatrix).xyz;
        vec3 eyeRay = normalize(spot - cameraPosition);
        vec3 ray = reflect(eyeRay, normalize(mix(vec3(0., 1., 0.), n, 0.36)));
        vec3 stepRay = ray / max(0.055, ray.y);
        vec3 streak = vec3(0.);
        for (int i = 0; i < 4; i++) {
          vec4 band = lightAt(spot + stepRay * (1.6 + float(i) * 0.59));
          streak += band.rgb * (0.026 + band.a);
        }
        float water = smoothstep(0.66, 0.98, n.y) * smoothstep(0., 0.15, ray.y);
        outgoingLight *= 0.72;
        outgoingLight += streak * water * 0.76;
      ` : ''}
      #include <opaque_fragment>
    `).replace('#include <tonemapping_fragment>', `
      #include <tonemapping_fragment>
      #ifdef TONE_MAPPING
      // Restore coloured glass where the film curve rolls off to white.
      float peak = max(totalEmissiveRadiance.r, max(totalEmissiveRadiance.g, totalEmissiveRadiance.b));
      vec3 hue = totalEmissiveRadiance / max(peak, 0.001);
      float tube = smoothstep(0.8, 1.6, peak) * (1. - smoothstep(0.02, 0.2, min(hue.r, hue.g)));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, hue, tube * 0.96);
      #endif
    `);
  };
}

function atlasMaterial(map: THREE.Texture, side: THREE.Side, masked: boolean) {
  const material = new THREE.MeshStandardMaterial({ map, vertexColors: true, side });
  material.userData.atlas = true;
  if (masked) material.defines = { ...material.defines, MASKED_ATLAS: true };
  material.onBeforeCompile = (shader) => {
    const varyings = 'varying vec4 vTile; varying vec4 vGlow; varying vec3 vFinish;\n';
    shader.vertexShader = varyings + 'attribute vec4 tile; attribute vec4 glow; attribute vec3 finish;\n' +
      shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvTile = tile; vGlow = glow; vFinish = finish;');
    shader.fragmentShader = varyings + shader.fragmentShader
      .replace('#include <map_fragment>', `
        vec2 pixel = 8.0 / vec2(textureSize(map, 0));
        vec2 uv = vTile.xy + fract(vMapUv) * vTile.zw;
        vec2 dx = clamp(dFdx(vMapUv) * vTile.zw, -pixel, pixel);
        vec2 dy = clamp(dFdy(vMapUv) * vTile.zw, -pixel, pixel);
        vec4 sampleColor = vTile.z > 0.0 ? textureGrad(map, uv, dx, dy) : vec4(1.);
        #ifdef MASKED_ATLAS
          if (sampleColor.a < vFinish.z) discard;
        #endif
        diffuseColor.rgb *= sampleColor.rgb;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vGlow.rgb * mix(vec3(1.), sampleColor.rgb, vGlow.a);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.x;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.y;');
  };
  return material;
}

// Join static surfaces, preserving the glTF transform, tiled UVs, vertex tint
// and per-surface PBR values. Transparent and normal-mapped surfaces keep
// their original material, tangents and sorting.
function surfaces(model: THREE.Group): StaticMesh[] {
  const meshes: StaticMesh[] = [];
  model.updateMatrixWorld(true);
  model.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial)) return;
    const m = node.material;
    if (m.normalMap || m.transparent || m.metalnessMap || m.roughnessMap || m.aoMap || m.alphaMap) return;
    if (m.emissiveMap && m.emissiveMap.image !== m.map?.image) return;
    meshes.push(node);
  });
  return meshes;
}

export async function batchBuilding(
  model: THREE.Group,
  pause?: () => Promise<void>,
  kit?: Awaited<ReturnType<typeof atlasFor>>,
  finish?: (name: string) => number,
): Promise<void> {
  const meshes = surfaces(model);
  if (meshes.length < (kit ? 1 : 2)) return;
  const { tiles, map } = kit ?? await atlasFor(meshes, pause);
  const v = new THREE.Vector3();
  const uv = new THREE.Vector2();
  for (const [side, batch] of Map.groupBy(meshes, (m) => kit ? THREE.DoubleSide : m.material.side)) {
    const total = batch.reduce((n, m) => n + m.geometry.attributes.position.count, 0);
    const g = new THREE.BufferGeometry();
    function attribute(name: string, size: number) {
      const buffer = new THREE.BufferAttribute(new Float32Array(total * size), size);
      g.setAttribute(name, buffer);
      return buffer;
    }
    const positions = attribute('position', 3);
    const normals = attribute('normal', 3);
    const coords = attribute('uv', 2);
    const colors = attribute('color', 3);
    const tilesUV = attribute('tile', 4);
    const surface = attribute('finish', 3);
    const glow = attribute('glow', 4);
    const kind = finish && attribute('kind', 1);
    const indexCount = batch.reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count), 0);
    const indices = total > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
    let cursor = 0;
    let offset = 0;
    for (const mesh of batch) {
      const { geometry, material: m, matrixWorld } = mesh;
      const { position, normal, color, uv: tex } = geometry.attributes;
      const normalMatrix = new THREE.Matrix3().getNormalMatrix(matrixWorld);
      const region = m.map && tiles.get(m.map.image as ImageBitmap);
      const light = m.emissive.clone().multiplyScalar(m.emissiveIntensity);
      const share = finish?.(m.name) ?? 0;
      m.map?.updateMatrix();
      for (let i = 0; i < position.count; i++) {
        if (pause && i % 2048 === 0) await pause();
        const at = i + offset;
        v.fromBufferAttribute(position, i).applyMatrix4(matrixWorld);
        positions.setXYZ(at, v.x, v.y, v.z);
        v.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
        normals.setXYZ(at, v.x, v.y, v.z);
        if (region && tex) {
          uv.set(tex.getX(i), tex.getY(i)).applyMatrix3(m.map!.matrix);
          coords.setXY(at, uv.x, uv.y);
          const { width, height } = map.image;
          tilesUV.setXYZW(at, region.x / width, region.y / height, region.width / width, region.height / height);
        }
        colors.setXYZ(at, m.color.r * (color?.getX(i) ?? 1), m.color.g * (color?.getY(i) ?? 1), m.color.b * (color?.getZ(i) ?? 1));
        surface.setXYZ(at, m.metalness, m.roughness, m.alphaTest);
        glow.setXYZW(at, light.r, light.g, light.b, m.emissiveMap ? 1 : 0);
        kind?.setX(at, share);
      }
      const count = geometry.index?.count ?? position.count;
      for (let i = 0; i < count; i++) indices[cursor++] = offset + (geometry.index?.getX(i) ?? i);
      offset += position.count;
      mesh.removeFromParent();
    }
    g.setIndex(new THREE.BufferAttribute(indices, 1));
    const masked = batch.some(({ material }) => material.alphaTest > 0);
    const combined = new THREE.Mesh(g, atlasMaterial(map, side, masked));
    combined.receiveShadow = true;
    model.add(combined);
  }
}

// Meshopt keeps related triangles together. Test consecutive runs against the
// camera and pack just the visible indices into the original draw call. Keep
// the vertex data and triangle order intact, including the material seams.
export async function buildingView(model: THREE.Group, pause?: () => Promise<void>) {
  model.updateMatrixWorld(true);
  const clips: ((frusta: readonly THREE.Frustum[]) => void)[] = [];
  const point = new THREE.Vector3();
  const stride = 192 * 3;
  const used = new Set<THREE.BufferGeometry>();
  const shared = new Set<THREE.BufferGeometry>();
  model.traverse((item) => {
    if (!(item instanceof THREE.Mesh)) return;
    if (used.has(item.geometry)) shared.add(item.geometry);
    used.add(item.geometry);
  });
  for (const item of model.getObjectsByProperty('isMesh', true)) {
    if (!(item instanceof THREE.Mesh) || !(item.material instanceof THREE.MeshStandardMaterial) || item.material.transparent) continue;
    const geometry: THREE.BufferGeometry = item.geometry;
    // Avoid a scan of the combined mesh on its first visible frame.
    if (!geometry.boundingBox) {
      if (pause) await pause();
      geometry.computeBoundingBox();
    }
    if (!geometry.boundingSphere) {
      if (pause) await pause();
      geometry.computeBoundingSphere();
    }
    const { index, attributes: { position } } = geometry;
    if (!index || geometry.groups.length || shared.has(geometry) || index.count < 4096 * 3) continue;
    const source = index.array.slice();
    const runs: { faces: THREE.TypedArray; bounds: THREE.Box3; slot: number }[] = [];
    for (let start = 0; start < source.length; start += stride) {
      if (pause && start % (stride * 16) === 0) await pause();
      const faces = source.subarray(start, start + stride);
      const bounds = new THREE.Box3();
      for (const vertex of faces) bounds.expandByPoint(point.fromBufferAttribute(position, vertex));
      bounds.applyMatrix4(item.matrixWorld).expandByScalar(0.01);
      runs.push({ faces, bounds, slot: start });
    }
    index.setUsage(THREE.DynamicDrawUsage);
    clips.push((frusta) => {
      let count = 0;
      let dirty = false;
      for (const run of runs) {
        if (!frusta.some((frustum) => frustum.intersectsBox(run.bounds))) {
          run.slot = -1;
          continue;
        }
        if (run.slot !== count) {
          index.array.set(run.faces, count);
          run.slot = count;
          dirty = true;
        }
        count += run.faces.length;
      }
      geometry.setDrawRange(0, count);
      if (dirty) {
        index.clearUpdateRanges();
        index.addUpdateRange(0, count);
        index.needsUpdate = true;
      }
    });
  }
  return {
    model,
    clip(frusta: readonly THREE.Frustum[]) {
      for (const clip of clips) clip(frusta);
    },
  };
}

// The kit brings the flag as a still sheet joined to its pole. Take it out
// before the pole goes into the atlas, and keep its material for the waving one.
export function takeStillFlag(kit: THREE.Group): THREE.MeshStandardMaterial | undefined {
  const still = kit.getObjectsByProperty('isMesh', true).find((node): node is StaticMesh =>
    node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial && node.material.name === 'Cutout Tricolor');
  still?.removeFromParent();
  return still?.material;
}

// Each kit has one atlas across all its prototypes, including masked cloth
// and leaves. Only the two LODs of a prototype can contribute a draw call.
export async function unpackKit(model: THREE.Group, finish?: (name: string) => number): Promise<Map<string, StaticMesh>> {
  const atlas = await atlasFor(surfaces(model));
  const parts = new Map<string, StaticMesh>();
  for (const node of [...model.children]) {
    const [x, y, z] = node.userData.pivot;
    const local = new THREE.Group();
    local.position.set(-x, -y, -z);
    local.add(node);
    // Single-surface paving can keep its tiled normal map. Preserve its
    // transform on the instance so quantized positions stay in range.
    if (node instanceof THREE.Mesh && node.material instanceof THREE.MeshStandardMaterial) {
      local.updateMatrixWorld(true);
      parts.set(node.name, node as StaticMesh);
      continue;
    }
    await batchBuilding(local, undefined, atlas, finish);
    const mesh = local.children.at(-1);
    if (!(mesh instanceof THREE.Mesh)) throw new Error('Missing kit geometry for ' + node.name);
    parts.set(node.name, mesh as StaticMesh);
  }
  return parts;
}

// Small props have no separate distant file. Keep their source UV seams and
// use a shorter index buffer into the very same vertices and textures.
export async function distantGeometry(geometry: THREE.BufferGeometry, fraction: number): Promise<THREE.BufferGeometry> {
  const { position } = geometry.attributes;
  if (!MeshoptSimplifier.supported || !geometry.index) return geometry;
  await MeshoptSimplifier.ready;
  const points = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    points[i * 3] = position.getX(i);
    points[i * 3 + 1] = position.getY(i);
    points[i * 3 + 2] = position.getZ(i);
  }
  const faces = new Uint32Array(geometry.index.array);
  const [reduced] = MeshoptSimplifier.simplify(faces, points, 3, Math.floor(faces.length * fraction / 3) * 3, 0.035);
  const lite = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) lite.setAttribute(name, attribute);
  return lite.setIndex(new THREE.BufferAttribute(reduced, 1));
}
