import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import ranges from '../../art/realistic/game/light.json';
import skyInfo from '../../art/realistic/game/sky.json';
import sceneUrl from '../../art/realistic/game/scene.glb?url';
import skyUrl from '../../art/realistic/game/sky.webp?url';
import { SUN, SUNLIGHT, castSun } from './sun';
import { LEAFY, isTile, lightMap, relight, special, tile, uniforms } from './surfaces';

const MAPPED = ['arcade', 'city', 'ground'] as const;
const STREET_EYE = new THREE.Vector3(43, 2.4, 82);

async function makeSky(): Promise<THREE.Mesh> {
  const map = await new THREE.TextureLoader().loadAsync(skyUrl);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { map: { value: map }, range: { value: skyInfo.range }, share: { value: skyInfo.share } },
    vertexShader: `varying vec3 vWay; void main() { vWay = position; gl_Position = (projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0)).xyww; }`,
    fragmentShader: /* glsl */ `
      varying vec3 vWay;
      uniform sampler2D map;
      uniform float range;
      uniform float share;
      void main() {
        vec3 way = normalize(vWay);
        float u = atan(way.z, way.x) * 0.15915494 + 0.5;
        float v = acos(clamp(way.y, -1.0, 1.0)) * 0.31830989;
        gl_FragColor = vec4(textureLod(map, vec2(u, 1.0 - min(v / share, 0.999)), 0.0).rgb * range, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 64, 32), material);
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  sky.name = 'sky';
  return sky;
}

export async function loadPlace(renderer: THREE.WebGLRenderer, progress: (share: number) => void): Promise<THREE.Scene> {
  const scene = new THREE.Scene();
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [file, sky, ...lights] = await Promise.all([
    loader.loadAsync(sceneUrl, ({ loaded, total }) => total && progress((loaded / total) * 0.8)), makeSky(), ...MAPPED.map(lightMap),
  ]);
  const maps = Object.fromEntries(MAPPED.map((name, i) => [name, lights[i]]));
  const finished = new Map<string, THREE.MeshStandardMaterial>();
  const meshes: THREE.Mesh[] = [];
  file.scene.updateMatrixWorld(true);
  file.scene.traverse((node) => node instanceof THREE.Mesh && meshes.push(node));
  for (const mesh of meshes) {
    let group = '';
    for (let node: THREE.Object3D | null = mesh; node && !group; node = node.parent) {
      group = MAPPED.find((name) => node!.name === name) ?? '';
    }
    const plain = mesh.material as THREE.MeshStandardMaterial;
    const key = `${group}/${plain.name}/${plain.uuid}`;
    let material = finished.get(key);
    if (!material) {
      if (isTile(plain.name)) material = (await tile(plain.name, anisotropy)).clone();
      else {
        material = plain.clone();
        for (const map of [material.map, material.normalMap, material.roughnessMap]) if (map) map.anisotropy = 8;
        if (material.roughnessMap && !material.aoMap) material.aoMap = material.roughnessMap;
      }
      material.name = plain.name;
      special(material);
      const baked = Boolean(mesh.geometry.attributes._light);
      if (group) {
        material.lightMap = maps[group];
        relight(material, { light: 'map', range: ranges[group as (typeof MAPPED)[number]] });
      } else relight(material, { light: baked ? 'vertex' : 'none', range: ranges.vertex });
      if (!mesh.geometry.attributes.color) material.vertexColors = false;
      if (isTile(plain.name) && plain.name !== 'canvas') material.side = THREE.FrontSide;
      finished.set(key, material);
    }
    mesh.material = material;
    mesh.userData.group = group;
    mesh.userData.mirrored = group !== 'ground' && group !== 'tree' && !/^(floor|cobble)$|jacaranda|planter_pot|periwinkle|fern|pebbles/.test(plain.name);
    mesh.matrixAutoUpdate = false;
  }
  progress(0.9);
  const canvas = renderer.domElement;
  if (renderer.getContext().isContextLost()) await new Promise((resolve) => canvas.addEventListener('webglcontextrestored', resolve, { once: true }));
  scene.add(sky, file.scene);
  const sun = new THREE.DirectionalLight(SUNLIGHT, 1);
  sun.position.copy(SUN).multiplyScalar(50);
  scene.add(sun, sun.target);
  castSun(renderer, scene, (mesh) => {
    const { name, transparent } = mesh.material as THREE.Material;
    return mesh === sky || (transparent && !LEAFY.test(name)) || name === 'glass';
  });

  const generator = new THREE.PMREMGenerator(renderer);
  const black = generator.fromScene(new THREE.Scene());
  scene.environment = black.texture;
  uniforms.arcadeMap.value = black.texture;
  const capture = (position: THREE.Vector3) => generator.fromScene(scene, 0, 0.1, 400, { size: 256, position });
  for (let round = 0; round < 2; round++) {
    const street = capture(STREET_EYE);
    const arcade = capture(uniforms.arcadeEye.value);
    scene.environment = street.texture;
    uniforms.arcadeMap.value = arcade.texture;
    uniforms.glossPower.value = 1;
  }
  progress(1);
  return scene;
}
