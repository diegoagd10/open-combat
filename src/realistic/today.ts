import * as THREE from 'three';
import { ModelLoader, QUALITY, World, createRenderer } from '../mundo';
import { createView } from '../vista';
import { buildMap } from '../zocalo';

export class Today {
  readonly canvas: HTMLCanvasElement;
  private readonly map = buildMap();
  private readonly world = new World(this.map, 'Ultra');
  private readonly renderer = createRenderer('Ultra');
  private readonly view = createView(this.renderer, this.world.scene, this.map.boxes, true);
  private readonly camera = new THREE.PerspectiveCamera(60, 1, 0.05, 600);

  constructor() {
    this.canvas = this.renderer.domElement;
    this.canvas.hidden = true;
  }

  async load(): Promise<void> {
    await this.world.load(new ModelLoader(QUALITY.Ultra.detail), () => undefined);
    this.view.ready();
  }

  resize(ratio: number): void {
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.view.resize();
  }

  draw(from: THREE.PerspectiveCamera, seconds: number): void {
    this.camera.copy(from);
    this.world.update(this.camera.position, 1, seconds);
    this.view.draw(this.camera);
  }
}
