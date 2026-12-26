import * as THREE from 'three';
import { Cloth } from './cloth';

// Measured on the flag in art/models/plaza: 10.8 m long, hung from 29.4 m.
const FLAG = { width: 10.8, height: 6.17, hoist: 0.25, top: 29.4 };

// Seconds of wind before the first look, so the match does not open on a flat sheet.
const WARM_UP = 2;

/** The waving cloth. Its origin is the top of the hoist. */
export class Flag extends THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> {
  readonly bounds: THREE.Box3;
  private readonly cloth = new Cloth(FLAG.width, FLAG.height);

  /** Takes the material of the still flag in the kit and the center of its pole. */
  constructor(still: THREE.MeshStandardMaterial, x: number, z: number) {
    const geometry = new THREE.BufferGeometry();
    const material = still.clone();
    material.vertexColors = false;
    super(geometry, material);
    this.name = 'Flag';
    this.receiveShadow = true;
    this.position.set(x + FLAG.hoist, FLAG.top, z);
    const { cloth } = this;
    const moving = (data: Float32Array) => new THREE.BufferAttribute(data, 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', moving(cloth.positions));
    geometry.setAttribute('normal', moving(cloth.normals));
    geometry.setAttribute('uv', new THREE.BufferAttribute(cloth.uvs, 2));
    geometry.setIndex(new THREE.BufferAttribute(cloth.indices, 1));
    // In ten simulated minutes the cloth stayed between -0.4 and 10.9 m along
    // the wind, 8.5 m below the hoist and 4.3 m to each side.
    geometry.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -9.5, -5.5), new THREE.Vector3(11, 0.5, 5.5));
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
    this.bounds = geometry.boundingBox.clone().translate(this.position);
    for (let i = 0; i < WARM_UP * 60; i++) cloth.step();
  }

  update(seconds: number): void {
    this.cloth.update(seconds);
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
  }
}
