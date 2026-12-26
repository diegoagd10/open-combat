import * as THREE from 'three';
import area from '../art/light/area.json';
import detailUrl from '../art/light/detail.webp?url';
import lightUrl from '../art/light/portales.webp?url';

const [CELLS_X, CELLS_Y, CELLS_Z] = area.size.map((side) => side / area.cell);
const FACES = 6;

const vec3 = (values: readonly number[]) => `vec3(${values.map((value) => value.toFixed(4)).join(', ')})`;

const placeholder = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1);
placeholder.needsUpdate = true;

export const bounceUniforms = {
  bounceMap: { value: placeholder },
  bouncePower: { value: 0 },
  detailMap: { value: new THREE.Texture() },
};

export const BOUNCE_SHARE = /* glsl */ `
#ifndef BOUNCE_SHARE
#define BOUNCE_SHARE
uniform float bouncePower;
float bounceShare(vec3 place) {
  vec3 low = place - ${vec3(area.origin)};
  vec3 high = ${vec3(area.origin.map((from, i) => from + area.size[i]))} - place;
  return smoothstep(0.0, 4.0, min(high.x, min(low.z, high.z))) * smoothstep(0.0, 1.5, high.y) * smoothstep(-0.6, -0.2, low.y) * bouncePower;
}
#endif
`;

export const BOUNCE_PARS = /* glsl */ `
${BOUNCE_SHARE}
uniform highp sampler3D bounceMap;
vec4 bounceFace(vec3 cell, float face) {
  return textureLod(bounceMap, vec3(cell.xy, (cell.z + face) / ${FACES.toFixed(1)}), 0.0);
}
vec4 bounceLight(vec3 place, vec3 facing, vec3 way) {
  vec3 at = (place + facing * 0.3 - ${vec3(area.origin)}) / ${vec3(area.size)};
  vec3 edge = 0.5 / vec3(${CELLS_X}.0, ${CELLS_Z}.0, ${CELLS_Y}.0);
  vec3 cell = clamp(at.xzy, edge, 1.0 - edge);
  vec3 share = way * way;
  vec4 light = bounceFace(cell, way.x > 0.0 ? 0.0 : 1.0) * share.x
    + bounceFace(cell, way.y > 0.0 ? 2.0 : 3.0) * share.y
    + bounceFace(cell, way.z > 0.0 ? 4.0 : 5.0) * share.z;
  return vec4(light.rgb * light.rgb * ${area.peak.toFixed(1)}, light.a);
}`;

export const BOUNCE_START = /* glsl */ `
vec3 bouncePlace = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
float bounced = bounceShare(bouncePlace);
vec4 bounce = vec4(0.0, 0.0, 0.0, 1.0);
if (bounced > 0.0) bounce = bounceLight(bouncePlace, inverseTransformDirection(nonPerturbedNormal, viewMatrix), inverseTransformDirection(normal, viewMatrix));
float lampShade = mix(1.0, bounce.a, bounced);
`;

export const BOUNCE_END = /* glsl */ `
reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, material.diffuseColor * bounce.rgb, bounced);
reflectedLight.indirectSpecular *= mix(vec3(1.0), clamp(bounce.rgb * 5.0, 0.1, 1.6), bounced);
`;

async function loadLight(): Promise<THREE.Data3DTexture> {
  const image = await new THREE.ImageLoader().loadAsync(lightUrl);
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const paint = canvas.getContext('2d', { willReadFrequently: true })!;
  paint.drawImage(image, 0, 0);
  const { data } = paint.getImageData(0, 0, image.width, image.height);
  const texels = new Uint8Array(CELLS_X * CELLS_Z * CELLS_Y * FACES * 4);
  let at = 0;
  for (let face = 0; face < FACES; face++) for (let y = 0; y < CELLS_Y; y++) for (let z = 0; z < CELLS_Z; z++) {
    const color = 4 * ((face * CELLS_Z + z) * image.width + y * CELLS_X);
    const shade = color + 4 * FACES * CELLS_Z * image.width;
    for (let x = 0; x < CELLS_X; x++) {
      texels.set(data.subarray(color + 4 * x, color + 4 * x + 3), at);
      texels[at + 3] = data[shade + 4 * x];
      at += 4;
    }
  }
  const texture = new THREE.Data3DTexture(texels, CELLS_X, CELLS_Z, CELLS_Y * FACES);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

async function loadDetail(): Promise<THREE.Texture> {
  const texture = await new THREE.TextureLoader().loadAsync(detailUrl);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

export async function loadBounce(): Promise<void> {
  const [light, detail] = await Promise.all([loadLight(), loadDetail()]);
  bounceUniforms.bounceMap.value = light;
  bounceUniforms.detailMap.value = detail;
  bounceUniforms.bouncePower.value = 1;
}
