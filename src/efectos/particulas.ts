import * as THREE from 'three';

export type Surface = 'stone' | 'wood' | 'metal' | 'body';

type Particle = {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  tail: THREE.Vector3 | null;
  color: THREE.Color;
  age: number;
  life: number;
  size: number;
  growth: number;
  gravity: number;
  floor: number;
  drag: number;
  alpha: number;
};

type Seed = Partial<Omit<Particle, 'color'>> & Pick<Particle, 'position' | 'life' | 'size'> & { color: THREE.ColorRepresentation };

const STREAK = 0.022;

class Pool {
  readonly items: Particle[] = [];
  private next = 0;

  constructor(readonly size: number) {}

  add({ color, ...seed }: Seed): void {
    this.items[this.next] = {
      velocity: new THREE.Vector3(),
      tail: null,
      growth: 0,
      gravity: 0,
      floor: 0,
      drag: 0,
      alpha: 1,
      ...seed,
      age: 0,
      color: new THREE.Color(color),
    };
    this.next = (this.next + 1) % this.size;
  }

  advance(seconds: number): void {
    for (const item of this.items) {
      item.age += seconds;
      if (item.age >= item.life) continue;
      item.velocity.y -= item.gravity * seconds;
      item.velocity.multiplyScalar(Math.exp(-item.drag * seconds));
      item.position.addScaledVector(item.velocity, seconds);
      if (item.gravity > 0 && item.position.y < item.floor && item.velocity.y < 0) {
        item.position.y = item.floor;
        item.velocity.y *= -0.35;
        item.velocity.x *= 0.6;
        item.velocity.z *= 0.6;
      }
      item.size += item.growth * seconds;
    }
  }
}

class Streaks {
  readonly pool: Pool;
  readonly mesh: THREE.Mesh;
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly head: THREE.InstancedBufferAttribute;
  private readonly tail: THREE.InstancedBufferAttribute;
  private readonly paint: THREE.InstancedBufferAttribute;

  constructor(size: number, blending: THREE.Blending) {
    this.pool = new Pool(size);
    this.head = new THREE.InstancedBufferAttribute(new Float32Array(size * 4), 4);
    this.tail = new THREE.InstancedBufferAttribute(new Float32Array(size * 3), 3);
    this.paint = new THREE.InstancedBufferAttribute(new Float32Array(size * 4), 4);
    this.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    this.geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.geometry.setAttribute('head', this.head);
    this.geometry.setAttribute('tail', this.tail);
    this.geometry.setAttribute('paint', this.paint);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending,
      vertexShader: `
        attribute vec4 head;
        attribute vec3 tail;
        attribute vec4 paint;
        varying vec4 vPaint;
        varying vec2 vPlace;
        void main() {
          vec3 a = (viewMatrix * vec4(head.xyz, 1.0)).xyz;
          vec3 b = (viewMatrix * vec4(head.xyz - tail, 1.0)).xyz;
          vec3 across = normalize(cross(b - a, a) + vec3(1e-6, 0.0, 0.0));
          vPaint = paint;
          vPlace = position.xy;
          gl_Position = projectionMatrix * vec4(mix(a, b, position.y) + across * position.x * head.w, 1.0);
        }`,
      fragmentShader: `
        varying vec4 vPaint;
        varying vec2 vPlace;
        void main() {
          float edge = 1.0 - abs(vPlace.x);
          float core = smoothstep(0.55, 1.0, edge);
          gl_FragColor = vec4(mix(vPaint.rgb, vec3(1.0), core * 0.65), vPaint.a * smoothstep(0.0, 0.6, edge) * (1.0 - vPlace.y * vPlace.y));
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  update(seconds: number): void {
    this.pool.advance(seconds);
    let count = 0;
    for (const { position, velocity, tail, color, age, life, size, alpha } of this.pool.items) {
      if (age >= life) continue;
      const way = tail ?? velocity;
      const stretch = tail ? 1 : STREAK;
      this.head.setXYZW(count, position.x, position.y, position.z, size);
      this.tail.setXYZ(count, way.x * stretch, way.y * stretch, way.z * stretch);
      this.paint.setXYZW(count, color.r, color.g, color.b, alpha * (1 - (age / life) ** 2));
      count++;
    }
    this.geometry.instanceCount = count;
    this.head.needsUpdate = this.tail.needsUpdate = this.paint.needsUpdate = true;
  }
}

class Dust {
  readonly pool: Pool;
  readonly points: THREE.Points;
  private readonly geometry = new THREE.BufferGeometry();
  private readonly place: THREE.BufferAttribute;
  private readonly paint: THREE.BufferAttribute;
  private readonly material: THREE.ShaderMaterial;

  constructor(size: number) {
    this.pool = new Pool(size);
    this.place = new THREE.BufferAttribute(new Float32Array(size * 4), 4);
    this.paint = new THREE.BufferAttribute(new Float32Array(size * 4), 4);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(size * 3), 3));
    this.geometry.setAttribute('place', this.place);
    this.geometry.setAttribute('paint', this.paint);
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { height: { value: 1 } },
      vertexShader: `
        attribute vec4 place;
        attribute vec4 paint;
        uniform float height;
        varying vec4 vPaint;
        varying float vSeed;
        void main() {
          vec4 view = viewMatrix * vec4(place.xyz, 1.0);
          vPaint = paint;
          vSeed = fract(place.x * 7.3 + place.z * 3.1) * 6.0;
          gl_Position = projectionMatrix * view;
          gl_PointSize = place.w * height * projectionMatrix[1][1] / -view.z;
        }`,
      fragmentShader: `
        varying vec4 vPaint;
        varying float vSeed;
        void main() {
          vec2 p = gl_PointCoord * 2.0 - 1.0;
          float angle = atan(p.y, p.x);
          float edge = 0.78 + 0.12 * sin(angle * 3.0 + vSeed) + 0.08 * sin(angle * 5.0 - vSeed * 2.0);
          float alpha = 1.0 - smoothstep(0.05, edge, length(p));
          gl_FragColor = vec4(vPaint.rgb, vPaint.a * alpha);
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
  }

  update(seconds: number, height: number): void {
    this.material.uniforms.height.value = height;
    this.pool.advance(seconds);
    let count = 0;
    for (const { position, color, age, life, size, alpha } of this.pool.items) {
      if (age >= life) continue;
      this.place.setXYZW(count, position.x, position.y, position.z, size);
      this.paint.setXYZW(count, color.r, color.g, color.b, alpha * (1 - age / life) ** 1.5);
      count++;
    }
    this.geometry.setDrawRange(0, count);
    this.place.needsUpdate = this.paint.needsUpdate = true;
  }
}

const between = (from: number, to: number) => from + Math.random() * (to - from);

function scatter(normal: THREE.Vector3, spread: number, slow: number, fast: number): THREE.Vector3 {
  return new THREE.Vector3()
    .randomDirection()
    .multiplyScalar(spread)
    .add(normal)
    .normalize()
    .multiplyScalar(between(slow, fast));
}

function markTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const paint = canvas.getContext('2d')!;
  const halo = paint.createRadialGradient(64, 64, 4, 64, 64, 60);
  halo.addColorStop(0, 'rgba(255,255,255,1)');
  halo.addColorStop(0.28, 'rgba(255,255,255,.9)');
  halo.addColorStop(0.42, 'rgba(255,255,255,.35)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  paint.fillStyle = halo;
  paint.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

const MARKS: Record<Exclude<Surface, 'body'>, { size: number; color: number }> = {
  stone: { size: 0.2, color: 0x14110f },
  wood: { size: 0.13, color: 0x0d0704 },
  metal: { size: 0.11, color: 0x050607 },
};
const MARK_LIFE = 12;
const HEAT_LIFE = 0.7;
const MARK_LIMIT = 60;

type Mark = { stain: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; heat: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; age: number };

export class Particles {
  readonly root = new THREE.Group();
  private readonly sparks = new Streaks(700, THREE.AdditiveBlending);
  private readonly chips = new Streaks(240, THREE.NormalBlending);
  private readonly dust = new Dust(260);
  private readonly marks: Mark[] = [];
  private nextMark = 0;

  constructor() {
    this.root.add(this.dust.points, this.chips.mesh, this.sparks.mesh);
    const texture = markTexture();
    const plane = new THREE.PlaneGeometry();
    const layer = (blending: THREE.Blending, offset: number) => {
      const mesh = new THREE.Mesh(
        plane,
        new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          depthWrite: false,
          blending,
          polygonOffset: true,
          polygonOffsetFactor: offset,
          polygonOffsetUnits: offset,
        }),
      );
      mesh.visible = false;
      this.root.add(mesh);
      return mesh;
    };
    for (let i = 0; i < MARK_LIMIT; i++) {
      this.marks.push({ stain: layer(THREE.NormalBlending, -2), heat: layer(THREE.AdditiveBlending, -4), age: Infinity });
    }
  }

  beam(from: THREE.Vector3, to: THREE.Vector3, color: number, size: number, life: number): void {
    this.sparks.pool.add({ position: to.clone(), tail: to.clone().sub(from), color, size, life });
  }

  smoke(position: THREE.Vector3, direction: THREE.Vector3, amount: number): void {
    for (let i = 0; i < amount; i++) {
      this.dust.pool.add({
        position: position.clone().addScaledVector(direction, between(0, 0.25)),
        velocity: scatter(direction, 0.5, 0.3, 1.4),
        color: 0x6f7886,
        life: between(0.4, 0.9),
        size: 0.12,
        growth: 0.7,
        drag: 3,
        alpha: 0.16,
      });
    }
  }

  puff(point: THREE.Vector3, amount: number): void {
    for (let i = 0; i < amount; i++) {
      this.dust.pool.add({
        position: point.clone(),
        velocity: scatter(new THREE.Vector3(0, 0.8, 0), 1, 1.5, 6),
        color: i % 3 ? 0x4a3f5c : 0x8a5a6a,
        life: between(0.8, 2),
        size: between(0.5, 0.9),
        growth: between(0.9, 1.7),
        drag: 3,
        alpha: 0.3,
      });
    }
  }

  burst(point: THREE.Vector3, colors: readonly number[], amount: number, speed: number, floor: number): void {
    for (let i = 0; i < amount; i++) {
      this.sparks.pool.add({
        position: point.clone(),
        velocity: scatter(new THREE.Vector3(0, 0.6, 0), 1, speed * 0.3, speed),
        color: colors[i % colors.length],
        life: between(0.35, 1.1),
        size: between(0.012, 0.026),
        gravity: 9,
        floor: floor + 0.01,
        drag: 1.6,
      });
    }
  }

  impact(surface: Surface, point: THREE.Vector3, normal: THREE.Vector3, color: number, ground: number, share = 1): void {
    const floor = ground + 0.01;
    const origin = point.clone().addScaledVector(normal, 0.02);
    const repeat = (amount: number, make: () => void) => {
      for (let i = Math.ceil(amount * share); i > 0; i--) make();
    };
    const spark = (paint: number, spread: number, fast: number) =>
      this.sparks.pool.add({
        position: origin.clone(),
        velocity: scatter(normal, spread, fast * 0.25, fast),
        color: paint,
        life: between(0.15, 0.55),
        size: between(0.006, 0.013),
        gravity: 12,
        floor,
        drag: 1.4,
      });
    const puff = (paint: number, size: number, alpha: number) =>
      this.dust.pool.add({
        position: origin.clone(),
        velocity: scatter(normal, 0.75, 0.3, 2.2),
        color: paint,
        life: between(0.5, 1.3),
        size,
        growth: between(0.4, 0.9),
        drag: 3.2,
        alpha,
      });
    const chip = (paint: number, size: number) =>
      this.chips.pool.add({
        position: origin.clone(),
        velocity: scatter(normal, 0.8, 1, 4.5),
        color: paint,
        life: between(0.4, 0.9),
        size,
        gravity: 14,
        floor,
      });

    spark(color, 0.3, 2);
    if (surface === 'stone') {
      repeat(9, () => puff(0xa89f92, 0.16, 0.42));
      repeat(7, () => chip(0x8d857a, between(0.008, 0.02)));
      repeat(5, () => spark(0xffb35c, 0.8, 6));
    } else if (surface === 'wood') {
      repeat(5, () => puff(0x8a6646, 0.12, 0.32));
      repeat(12, () => chip(0xb8834f, between(0.006, 0.012)));
      repeat(3, () => spark(0xff8a3c, 0.7, 4));
    } else if (surface === 'metal') {
      repeat(24, () => spark(0xffc46b, 0.85, 9));
      repeat(2, () => puff(0x9aa3ad, 0.08, 0.16));
    } else {
      repeat(16, () => spark(color, 0.9, 5));
      repeat(3, () => puff(color, 0.14, 0.16));
    }
    if (surface !== 'body') this.mark(surface, origin, normal, color);
  }

  update(seconds: number, height: number): void {
    this.sparks.update(seconds);
    this.chips.update(seconds);
    this.dust.update(seconds, height);
    for (const mark of this.marks) {
      if (mark.age >= MARK_LIFE) continue;
      mark.age += seconds;
      mark.stain.visible = mark.age < MARK_LIFE;
      mark.heat.visible = mark.age < HEAT_LIFE;
      mark.stain.material.opacity = Math.min(0.9, (MARK_LIFE - mark.age) / 3);
      mark.heat.material.opacity = Math.max(0, 1 - mark.age / HEAT_LIFE) ** 2;
    }
  }

  private mark(surface: Exclude<Surface, 'body'>, point: THREE.Vector3, normal: THREE.Vector3, color: number): void {
    const mark = this.marks[this.nextMark++ % this.marks.length];
    const { size, color: stain } = MARKS[surface];
    mark.age = 0;
    mark.stain.material.color.set(stain);
    mark.heat.material.color.set(color);
    const scale = size * between(0.85, 1.2);
    for (const [mesh, grow] of [[mark.stain, 1], [mark.heat, 1.5]] as const) {
      mesh.position.copy(point).addScaledVector(normal, -0.012);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      mesh.rotateZ(Math.random() * Math.PI * 2);
      mesh.scale.setScalar(scale * grow);
    }
  }
}
