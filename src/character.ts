import * as THREE from 'three';

const STRIDE_FREQUENCY = 2.1;
const LIMB_SPREAD = 0.45;

export class Character {
  readonly root = new THREE.Group();
  private readonly limbs: { pivot: THREE.Group; phase: number }[] = [];
  private stride = 0;
  private swing = 0;

  constructor() {
    this.part(this.root, [0.5, 0.62, 0.28], [0, 1.13, 0], 0.16);
    this.part(this.root, [0.34, 0.34, 0.34], [0, 1.63, 0], 0.97);
    this.part(this.root, [0.28, 0.09, 0.03], [0, 1.66, -0.18], 0.05);
    this.part(this.root, [0.36, 0.42, 0.14], [0, 1.17, 0.21], 0.4);
    this.limb(-0.13, 0.82, [0.2, 0.82, 0.22], 0.3, 0);
    this.limb(0.13, 0.82, [0.2, 0.82, 0.22], 0.3, Math.PI);
    this.limb(-0.34, 1.42, [0.16, 0.64, 0.18], 0.3, Math.PI);
    this.limb(0.34, 1.42, [0.16, 0.64, 0.18], 0.3, 0);
  }

  animate(distance: number, moving: boolean, seconds: number): void {
    this.stride += distance * STRIDE_FREQUENCY;
    this.swing = THREE.MathUtils.damp(this.swing, moving ? 0.65 : 0, 12, seconds);
    for (const { pivot, phase } of this.limbs) {
      pivot.rotation.x = Math.sin(this.stride + phase) * this.swing;
    }
  }

  lean(angle: number, spread: number): void {
    this.root.rotation.z = angle;
    for (const { pivot } of this.limbs) pivot.rotation.z = Math.sign(pivot.position.x) * spread * LIMB_SPREAD;
  }

  private limb(x: number, y: number, size: [number, number, number], shade: number, phase: number): void {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    this.part(pivot, size, [0, -size[1] / 2, 0], shade);
    this.root.add(pivot);
    this.limbs.push({ pivot, phase });
  }

  private part(
    parent: THREE.Object3D,
    size: [number, number, number],
    position: [number, number, number],
    shade: number,
  ): void {
    const color = new THREE.Color().setRGB(shade, shade, shade, THREE.SRGBColorSpace);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshLambertMaterial({ color }));
    mesh.position.set(...position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}
