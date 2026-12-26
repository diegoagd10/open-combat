import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SUN, SUN_SHADE, sunUniforms } from './sun';
import { uniforms } from './surfaces';

const MIRROR_HEIGHT = 0.1;
const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const DEPTH = /* glsl */ `
uniform highp sampler2D depthMap;
uniform mat4 unproject;
vec3 placeAt(vec2 uv) {
  vec4 p = unproject * vec4(vec3(uv, texture2D(depthMap, uv).r) * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}`;

const quad = (inputs: Record<string, THREE.IUniform>, fragmentShader: string) =>
  new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: inputs, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false }));

export class Picture {
  private readonly half = { type: THREE.HalfFloatType };
  private readonly raw = new THREE.WebGLRenderTarget(1, 1, { ...this.half, samples: 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) });
  private readonly lit = new THREE.WebGLRenderTarget(1, 1, { ...this.half, depthBuffer: false });
  private readonly beams = new THREE.WebGLRenderTarget(1, 1, { ...this.half, depthBuffer: false });
  private readonly calm = new THREE.WebGLRenderTarget(1, 1, { ...this.half, depthBuffer: false });
  private readonly shown = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly mirror = new THREE.WebGLRenderTarget(1, 1, { ...this.half, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  private readonly bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.1, 0.75, 0.9);
  private readonly mirrorCamera = new THREE.PerspectiveCamera();
  private readonly unproject = { value: new THREE.Matrix4() };
  private readonly eye = { value: new THREE.Vector3() };
  private readonly dust;
  private readonly smooth;
  private readonly blend;
  private readonly finish;
  private readonly crisp;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    private readonly scene: THREE.Scene,
    private readonly mirrored: (object: THREE.Object3D) => boolean,
  ) {
    const depthMap = { value: this.raw.depthTexture };
    const { unproject, eye } = this;
    this.dust = quad({ depthMap, unproject, eye, ...sunUniforms }, /* glsl */ `
      varying vec2 vUv;
      uniform vec3 eye;
      ${DEPTH}
      ${SUN_SHADE}
      void main() {
        vec3 way = placeAt(vUv) - eye;
        float reach = min(length(way), 42.0);
        way = normalize(way);
        float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float sum = 0.0;
        float before = 0.0;
        for (int i = 0; i < 28; i++) {
          float share = (float(i) + turn) / 28.0;
          float here = reach * share * share;
          vec3 place = eye + way * here;
          float inside = smoothstep(37.0, 35.6, place.x) * step(place.y, 3.95) * step(23.0, place.x);
          sum += sunOpen(place) * (here - before) * mix(0.12, 1.0, inside);
          before = here;
        }
        float facing = dot(way, sunWay);
        float g = 0.62;
        float phase = 0.0796 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * facing, 1.5) + 0.025;
        gl_FragColor = vec4(vec3(sum * phase), reach);
      }`);
    this.smooth = quad({ depthMap, unproject, beams: { value: this.beams.texture } }, /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D beams;
      void main() {
        vec2 pixel = 1.0 / vec2(textureSize(beams, 0));
        vec4 here = texture2D(beams, vUv);
        float sum = 0.0;
        float total = 0.0;
        for (int x = -3; x <= 3; x++) for (int y = -3; y <= 3; y++) {
          vec4 near = texture2D(beams, vUv + vec2(x, y) * pixel);
          float weight = 1.0 / (0.03 + abs(near.a - here.a) / max(1.0, here.a * 0.12));
          sum += near.r * weight;
          total += weight;
        }
        gl_FragColor = vec4(vec3(sum / total), here.a);
      }`);
    this.blend = quad({ depthMap, unproject, eye, raw: { value: this.raw.texture }, calm: { value: this.calm.texture }, sunColor: sunUniforms.sunColor }, /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D raw;
      uniform sampler2D calm;
      uniform vec3 eye;
      uniform vec3 sunColor;
      ${DEPTH}
      void main() {
        vec3 color = texture2D(raw, vUv).rgb;
        float depth = texture2D(depthMap, vUv).r;
        float reach = depth < 1.0 ? length(placeAt(vUv) - eye) : 130.0;
        float haze = 1.0 - exp(-reach * 0.00045);
        color = mix(color, vec3(0.62, 0.72, 0.86), haze);
        color += texture2D(calm, vUv).r * sunColor * 0.0065;
        gl_FragColor = vec4(min(color, vec3(30.0)), 1.0);
      }`);
    this.finish = quad({ lit: { value: this.lit.texture }, exposure: { value: 1 }, seconds: uniforms.seconds }, /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D lit;
      uniform float exposure;
      vec3 contrast(vec3 x) {
        vec3 x2 = x * x;
        vec3 x4 = x2 * x2;
        return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
      }
      vec3 agx(vec3 color) {
        const mat3 inset = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
        const mat3 outset = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
        color = inset * color;
        color = clamp((log2(max(color, vec3(1e-10))) + 12.47393) / 16.5, 0.0, 1.0);
        color = contrast(color);
        color = pow(max(color, 0.0), vec3(1.24));
        float grey = dot(color, vec3(0.2126, 0.7152, 0.0722));
        color = grey + (color - grey) * 1.2;
        return clamp(outset * color, 0.0, 1.0);
      }
      void main() {
        vec2 off = vUv - 0.5;
        vec3 color = texture2D(lit, vUv).rgb;
        color *= exposure * (1.0 - 0.5 * dot(off, off));
        gl_FragColor = vec4(agx(color), 1.0);
      }`);
    this.crisp = quad({ shown: { value: this.shown.texture }, seconds: uniforms.seconds }, /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D shown;
      uniform float seconds;
      void main() {
        vec2 pixel = 1.0 / vec2(textureSize(shown, 0));
        vec3 here = texture2D(shown, vUv).rgb;
        vec3 a = texture2D(shown, vUv + vec2(pixel.x, 0.0)).rgb;
        vec3 b = texture2D(shown, vUv - vec2(pixel.x, 0.0)).rgb;
        vec3 c = texture2D(shown, vUv + vec2(0.0, pixel.y)).rgb;
        vec3 d = texture2D(shown, vUv - vec2(0.0, pixel.y)).rgb;
        vec3 color = clamp(here + (here * 4.0 - a - b - c - d) * 0.1, min(here, min(min(a, b), min(c, d))), max(here, max(max(a, b), max(c, d))));
        vec3 q = fract(vec3(gl_FragCoord.xyx + mod(seconds, 7.0) * 61.0) * 0.1031);
        q += dot(q, q.yzx + 33.33);
        gl_FragColor = vec4(color + (fract((q.x + q.y) * q.z) - 0.5) * 0.022, 1.0);
      }`);
    uniforms.mirrorMap.value = this.mirror.texture;
  }

  set exposure(value: number) {
    (this.finish.material as THREE.ShaderMaterial).uniforms.exposure.value = value;
  }

  get exposure(): number {
    return (this.finish.material as THREE.ShaderMaterial).uniforms.exposure.value as number;
  }

  resize(): void {
    const { x, y } = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    for (const target of [this.raw, this.lit, this.shown]) target.setSize(x, y);
    for (const target of [this.beams, this.calm, this.mirror]) target.setSize(Math.ceil(x / 2), Math.ceil(y / 2));
    this.bloom.setSize(x, y);
  }

  draw(camera: THREE.PerspectiveCamera): void {
    const { renderer, scene } = this;
    camera.updateMatrixWorld();
    this.reflect(camera);
    renderer.setRenderTarget(this.raw);
    renderer.render(scene, camera);
    this.eye.value.setFromMatrixPosition(camera.matrixWorld);
    this.unproject.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    this.pass(this.dust, this.beams);
    this.pass(this.smooth, this.calm);
    this.pass(this.blend, this.lit);
    this.bloom.render(renderer, this.shown, this.lit, 0, false);
    this.pass(this.finish, this.shown);
    this.pass(this.crisp, null);
  }

  private pass(step: FullScreenQuad, target: THREE.WebGLRenderTarget | null): void {
    this.renderer.setRenderTarget(target);
    step.render(this.renderer);
  }

  private reflect(camera: THREE.PerspectiveCamera): void {
    const { mirrorCamera, renderer, scene } = this;
    uniforms.mirrorPower.value = 0;
    if (camera.position.y < MIRROR_HEIGHT) return;
    const flip = new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * MIRROR_HEIGHT, 0);
    mirrorCamera.matrixAutoUpdate = false;
    mirrorCamera.matrixWorldAutoUpdate = false;
    mirrorCamera.matrixWorld.multiplyMatrices(flip, camera.matrixWorld).multiply(new THREE.Matrix4().makeScale(1, -1, 1));
    mirrorCamera.matrixWorldInverse.copy(mirrorCamera.matrixWorld).invert();
    mirrorCamera.projectionMatrix.copy(camera.projectionMatrix);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -MIRROR_HEIGHT - 0.01).applyMatrix4(mirrorCamera.matrixWorldInverse);
    const clip = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = mirrorCamera.projectionMatrix.elements;
    const corner = new THREE.Vector4((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(corner));
    e[2] = clip.x;
    e[6] = clip.y;
    e[10] = clip.z + 1;
    e[14] = clip.w;
    mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();
    uniforms.mirrorMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(mirrorCamera.projectionMatrix).multiply(mirrorCamera.matrixWorldInverse);
    const hidden: THREE.Object3D[] = [];
    scene.traverse((object) => {
      if (object.visible && !this.mirrored(object)) {
        object.visible = false;
        hidden.push(object);
      }
    });
    renderer.setRenderTarget(this.mirror);
    renderer.render(scene, mirrorCamera);
    for (const object of hidden) object.visible = true;
    uniforms.mirrorPower.value = 1;
  }
}

export { SUN };
