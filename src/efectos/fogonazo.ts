import * as THREE from 'three';
import type { Particles } from './particulas';

export type FlashStyle = { color: number; size: number; life: number; light: number; spikes: number; smoke: number };

function starTexture(spikes: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const paint = canvas.getContext('2d')!;
  paint.translate(128, 128);
  const glow = paint.createRadialGradient(0, 0, 0, 0, 0, 126);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.14, 'rgba(255,255,255,.75)');
  glow.addColorStop(0.4, 'rgba(255,255,255,.16)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  paint.fillStyle = glow;
  paint.fillRect(-128, -128, 256, 256);
  for (let i = 0; i < spikes; i++) {
    const length = i % 2 ? 78 : 122;
    const ray = paint.createLinearGradient(0, 0, length, 0);
    ray.addColorStop(0, 'rgba(255,255,255,1)');
    ray.addColorStop(1, 'rgba(255,255,255,0)');
    paint.fillStyle = ray;
    paint.beginPath();
    paint.moveTo(0, -11);
    paint.lineTo(length, 0);
    paint.lineTo(0, 11);
    paint.fill();
    paint.rotate((Math.PI * 2) / spikes);
  }
  return new THREE.CanvasTexture(canvas);
}

export class MuzzleFlash {
  readonly root = new THREE.Group();
  private readonly glow: THREE.Sprite;
  private readonly heart: THREE.Sprite;
  private readonly light = new THREE.PointLight(0xffffff, 0, 9, 2);
  private readonly textures = new Map<number, THREE.CanvasTexture>();
  private style: FlashStyle | null = null;
  private age = 0;

  constructor(
    private readonly particles: Particles,
    lit = true,
  ) {
    const sprite = () =>
      new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.glow = sprite();
    this.heart = sprite();
    this.glow.visible = this.heart.visible = false;
    this.root.add(this.glow, this.heart);
    if (lit) this.root.add(this.light);
  }

  fire(style: FlashStyle, muzzle: THREE.Vector3, direction: THREE.Vector3): void {
    this.style = style;
    this.age = 0;
    this.root.position.copy(muzzle).addScaledVector(direction, 0.05);
    this.light.position.copy(direction).multiplyScalar(0.25);
    this.light.color.set(style.color);
    let texture = this.textures.get(style.spikes);
    if (!texture) this.textures.set(style.spikes, (texture = starTexture(style.spikes)));
    for (const sprite of [this.glow, this.heart]) {
      if (sprite.material.map !== texture) {
        sprite.material.map = texture;
        sprite.material.needsUpdate = true;
      }
      sprite.material.rotation = Math.random() * Math.PI;
      sprite.visible = true;
    }
    this.glow.material.color.set(style.color);
    const tip = muzzle.clone().addScaledVector(direction, style.size * 0.95);
    this.particles.beam(tip, muzzle, style.color, style.size * 0.13, style.life);
    this.particles.smoke(muzzle, direction, style.smoke);
    this.update(0);
  }

  move(muzzle: THREE.Vector3): void {
    if (this.style) this.root.position.copy(muzzle);
  }

  get busy(): boolean {
    return this.style !== null;
  }

  update(seconds: number): void {
    if (!this.style) return;
    const { size, life, light } = this.style;
    this.age += seconds;
    const left = Math.max(0, 1 - this.age / life);
    this.glow.material.opacity = left;
    this.heart.material.opacity = left ** 2;
    this.glow.scale.setScalar(size * (1.15 - left * 0.3));
    this.heart.scale.setScalar(size * 0.45);
    this.light.intensity = light * left ** 2;
    if (left > 0) return;
    this.glow.visible = this.heart.visible = false;
    this.style = null;
  }
}
