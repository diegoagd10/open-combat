import * as THREE from 'three';

const ELEVATION = THREE.MathUtils.degToRad(27);
const HEADING = THREE.MathUtils.degToRad(30);
export const SUN = new THREE.Vector3(
  Math.cos(ELEVATION) * Math.cos(HEADING), Math.sin(ELEVATION), Math.cos(ELEVATION) * Math.sin(HEADING),
);
export const SUNLIGHT = new THREE.Color().setRGB(1, 0.8, 0.6).multiplyScalar(9);

const CENTER = new THREE.Vector3(38, 4, 80);
const HALF_WIDTH = 36;
const HALF_HEIGHT = 20;
const DEPTH = 120;

export const sunUniforms = {
  sunMap: { value: null as THREE.Texture | null },
  sunDepth: { value: null as THREE.Texture | null },
  sunMatrix: { value: new THREE.Matrix4() },
  sunWay: { value: SUN },
  sunColor: { value: SUNLIGHT },
};

export const SUN_SHADE = /* glsl */ `
uniform highp sampler2DShadow sunMap;
uniform highp sampler2D sunDepth;
uniform mat4 sunMatrix;
uniform vec3 sunWay;
uniform vec3 sunColor;
const vec2 SUN_SPAN = vec2(${(HALF_WIDTH * 2).toFixed(1)}, ${(HALF_HEIGHT * 2).toFixed(1)});
vec2 sunDisk(int i, int count, float turn) {
  float r = sqrt((float(i) + 0.5) / float(count));
  float a = float(i) * 2.399963 + turn;
  return vec2(cos(a), sin(a)) * r;
}
float sunShade(vec3 place, vec3 face, float turn) {
  float slope = 1.0 - abs(dot(face, sunWay));
  vec4 spot = sunMatrix * vec4(place + face * (0.006 + 0.03 * slope), 1.0);
  if (any(lessThan(spot.xyz, vec3(0.002))) || any(greaterThan(spot.xyz, vec3(0.998)))) return 1.0;
  float gap = 0.0;
  float count = 0.0;
  for (int i = 0; i < 10; i++) {
    float depth = textureLod(sunDepth, spot.xy + sunDisk(i, 10, turn) * 0.13 / SUN_SPAN, 0.0).r;
    float ahead = (spot.z - depth) * ${DEPTH.toFixed(1)};
    if (ahead > 0.03) { gap += ahead; count += 1.0; }
  }
  float width = count > 0.0 ? clamp(gap / count * 0.0105, 0.009, 0.15) : 0.012;
  float lit = 0.0;
  for (int i = 0; i < 16; i++) lit += texture(sunMap, vec3(spot.xy + sunDisk(i, 16, turn) * width / SUN_SPAN, spot.z - 0.00004));
  return lit / 16.0;
}
float sunOpen(vec3 place) {
  vec4 spot = sunMatrix * vec4(place, 1.0);
  if (any(lessThan(spot.xyz, vec3(0.0))) || any(greaterThan(spot.xyz, vec3(1.0)))) return 1.0;
  return step(spot.z, textureLod(sunDepth, spot.xy, 0.0).r);
}`;

function depthTarget(width: number, height: number, compare: boolean): THREE.WebGLRenderTarget {
  const depthTexture = new THREE.DepthTexture(width, height, THREE.FloatType);
  depthTexture.minFilter = depthTexture.magFilter = compare ? THREE.LinearFilter : THREE.NearestFilter;
  if (compare) depthTexture.compareFunction = THREE.LessEqualCompare;
  return new THREE.WebGLRenderTarget(width, height, { depthTexture, type: THREE.UnsignedByteType });
}

export function castSun(renderer: THREE.WebGLRenderer, scene: THREE.Scene, skip: (mesh: THREE.Mesh) => boolean): void {
  const camera = new THREE.OrthographicCamera(-HALF_WIDTH, HALF_WIDTH, HALF_HEIGHT, -HALF_HEIGHT, 0, DEPTH);
  camera.position.copy(CENTER).addScaledVector(SUN, DEPTH / 2);
  camera.lookAt(CENTER);
  camera.updateMatrixWorld();
  sunUniforms.sunMatrix.value
    .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(camera.projectionMatrix)
    .multiply(camera.matrixWorldInverse);
  const restore: (() => void)[] = [];
  const swapped = new Map<THREE.Material, THREE.Material>();
  scene.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const { material, visible } = node;
    restore.push(() => Object.assign(node, { material, visible }));
    if (skip(node)) node.visible = false;
    let plain = swapped.get(material);
    if (!plain) {
      const { map, alphaMap, alphaTest } = material as THREE.MeshStandardMaterial;
      const cut = alphaTest > 0;
      plain = new THREE.MeshBasicMaterial({ map: cut ? map : null, alphaMap: cut ? alphaMap : null, alphaTest, side: THREE.DoubleSide });
      swapped.set(material, plain);
    }
    node.material = plain;
  });
  for (const [compare, size] of [[true, 8192], [false, 2048]] as const) {
    const target = depthTarget(size, size / 2, compare);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    sunUniforms[compare ? 'sunMap' : 'sunDepth'].value = target.depthTexture;
  }
  renderer.setRenderTarget(null);
  for (const undo of restore) undo();
  for (const plain of swapped.values()) plain.dispose();
}
