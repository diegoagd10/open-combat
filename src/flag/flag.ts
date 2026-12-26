import * as THREE from 'three';
import { Cloth } from './cloth';

// Measured on the flag in art/models/plaza: 10.8 m long, hung from 29.4 m.
export const FLAG = { width: 10.8, height: 6.17, hoist: 0.25, top: 29.4 };

/** A mesh with its origin at the top of the hoist. Call `update` each frame. */
export class Flag extends THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
  readonly cloth = new Cloth(FLAG.width, FLAG.height);

  constructor(material: THREE.Material) {
    const geometry = new THREE.BufferGeometry();
    super(geometry, material);
    const { cloth } = this;
    const moving = (data: Float32Array) => new THREE.BufferAttribute(data, 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', moving(cloth.positions));
    geometry.setAttribute('normal', moving(cloth.normals));
    geometry.setAttribute('uv', new THREE.BufferAttribute(cloth.uvs, 2));
    geometry.setIndex(new THREE.BufferAttribute(cloth.indices, 1));
    // The cloth cannot reach farther than its own diagonal from the hoist.
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -FLAG.height / 2, 0), FLAG.width + FLAG.height / 2);
  }

  update(seconds: number): void {
    this.cloth.update(seconds);
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
  }
}
