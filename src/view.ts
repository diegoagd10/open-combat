import type * as THREE from 'three';
import type { Box } from './geometry';
import type { MapScene } from './mundo';
import { UltraView } from './ultra';

export interface View {
  ready(): void;
  resize(): void;
  draw(camera: THREE.PerspectiveCamera): void;
}

export function createView(renderer: THREE.WebGLRenderer, scene: MapScene, boxes: readonly Box[], ultra: boolean): View {
  if (ultra) return new UltraView(renderer, scene, boxes);
  return { ready() {}, resize() {}, draw: (camera) => renderer.render(scene, camera) };
}
