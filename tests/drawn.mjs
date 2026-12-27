// Test support: the map as it is drawn: every triangle of the near models, placed as src/mundo.ts places them, with rays against it.
import { basename } from 'node:path';
import { globSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const LEAF = 6;

// The triangles of a node in a flat list, with 9 numbers each.
function triangles(nodes, shift = [0, 0, 0]) {
  const out = [];
  const point = new THREE.Vector3();
  const visit = (node) => {
    const matrix = new THREE.Matrix4().fromArray(node.getWorldMatrix());
    for (const item of node.getMesh()?.listPrimitives() ?? []) {
      const position = item.getAttribute('POSITION');
      const index = item.getIndices();
      for (let i = 0; i < (index ?? position).getCount(); i++) {
        point.fromArray(position.getElement(index ? index.getScalar(i) : i, [])).applyMatrix4(matrix);
        out.push(point.x - shift[0], point.y - shift[1], point.z - shift[2]);
      }
    }
    node.listChildren().forEach(visit);
  };
  nodes.forEach(visit);
  return Float32Array.from(out);
}

// A tree of boxes over the triangles of one model.
class Tree {
  constructor(soup) {
    this.soup = soup;
    const count = soup.length / 9;
    this.order = Uint32Array.from({ length: count }, (_, i) => i);
    this.centers = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) this.centers[i * 3 + k] = (soup[i * 9 + k] + soup[i * 9 + 3 + k] + soup[i * 9 + 6 + k]) / 3;
    this.root = this.split(0, count);
  }
  split(from, to) {
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++) {
      for (let j = 0; j < 9; j++) {
        const value = this.soup[this.order[i] * 9 + j];
        if (value < low[j % 3]) low[j % 3] = value;
        if (value > high[j % 3]) high[j % 3] = value;
      }
    }
    const node = { low, high, from, to };
    if (to - from <= LEAF) return node;
    const size = high.map((value, k) => value - low[k]);
    const axis = size.indexOf(Math.max(...size));
    this.order.subarray(from, to).sort((a, b) => this.centers[a * 3 + axis] - this.centers[b * 3 + axis]);
    const middle = (from + to) >> 1;
    node.a = this.split(from, middle);
    node.b = this.split(middle, to);
    return node;
  }
  ray(o, d, limit) {
    const stack = [this.root];
    let best = limit;
    while (stack.length) {
      const node = stack.pop();
      if (enter(node.low, node.high, o, d, best) === null) continue;
      if (node.a) {
        stack.push(node.a, node.b);
        continue;
      }
      for (let i = node.from; i < node.to; i++) best = cross(this.soup, this.order[i] * 9, o, d, best);
    }
    return best;
  }
}

function enter(low, high, o, d, limit) {
  let near = 0;
  let far = limit;
  for (let k = 0; k < 3; k++) {
    const turn = 1 / d[k];
    const a = (low[k] - o[k]) * turn;
    const b = (high[k] - o[k]) * turn;
    if (Number.isNaN(a) || Number.isNaN(b)) continue;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
    if (near > far) return null;
  }
  return near;
}

// Both faces of a triangle count.
function cross(s, i, o, d, best) {
  const [ax, ay, az] = [s[i], s[i + 1], s[i + 2]];
  const [ux, uy, uz] = [s[i + 3] - ax, s[i + 4] - ay, s[i + 5] - az];
  const [vx, vy, vz] = [s[i + 6] - ax, s[i + 7] - ay, s[i + 8] - az];
  const px = d[1] * vz - d[2] * vy;
  const py = d[2] * vx - d[0] * vz;
  const pz = d[0] * vy - d[1] * vx;
  const turn = ux * px + uy * py + uz * pz;
  if (Math.abs(turn) < 1e-14) return best;
  const [tx, ty, tz] = [o[0] - ax, o[1] - ay, o[2] - az];
  const u = (tx * px + ty * py + tz * pz) / turn;
  if (u < -1e-6 || u > 1 + 1e-6) return best;
  const qx = ty * uz - tz * uy;
  const qy = tz * ux - tx * uz;
  const qz = tx * uy - ty * ux;
  const v = (d[0] * qx + d[1] * qy + d[2] * qz) / turn;
  if (v < -1e-6 || u + v > 1 + 1e-6) return best;
  const t = (vx * qx + vy * qy + vz * qz) / turn;
  return t > 1e-6 && t < best ? t : best;
}

export class Drawn {
  items = [];
  cells = new Map();
  static async build({ vehicles, props, kits }) {
    const drawn = new Drawn();
    const read = async (path) => (await io.read(path)).getRoot().listScenes()[0].listChildren();
    for (const path of globSync('art/models/*/*.glb').sort()) {
      const name = basename(path, '.glb');
      if (name.endsWith('-lejos')) continue;
      const nodes = await read(path);
      if (!(name in kits)) {
        drawn.add(name, new Tree(triangles(nodes)), new THREE.Matrix4());
        continue;
      }
      for (const [kind, list] of Map.groupBy(kits[name], (fixture) => fixture.name)) {
        const node = nodes.find((item) => item.getName() === kind);
        const tree = new Tree(triangles([node], node.getExtras().pivot));
        for (const { x, y = 0, z, yaw = 0, scale } of list) {
          const matrix = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
          if (scale) matrix.scale(new THREE.Vector3(...scale));
          drawn.add(kind, tree, matrix);
        }
      }
    }
    for (const [kind, list] of Map.groupBy([...vehicles, ...props], ({ name }) => name)) {
      const tree = new Tree(triangles(await read(`art/modelos/${kind}.glb`)));
      for (const { x, y, z, yaw } of list) drawn.add(kind, tree, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    }
    return drawn;
  }
  add(name, tree, matrix) {
    const { min, max } = new THREE.Box3(new THREE.Vector3(...tree.root.low), new THREE.Vector3(...tree.root.high)).applyMatrix4(matrix);
    this.items.push({ name, tree, matrix, back: matrix.clone().invert(), low: min.toArray(), high: max.toArray() });
  }
  // The first drawn surface along a ray.
  ray(from, way, limit) {
    let distance = limit;
    let name = null;
    for (const item of this.items) {
      if (enter(item.low, item.high, from, way, distance) === null) continue;
      const o = new THREE.Vector3(...from).applyMatrix4(item.back).toArray();
      const e = item.back.elements;
      // Not made unit length, so the distances stay those of the map.
      const d = [0, 1, 2].map((k) => e[k] * way[0] + e[4 + k] * way[1] + e[8 + k] * way[2]);
      const found = item.tree.ray(o, d, distance);
      if (found < distance) [distance, name] = [found, item.name];
    }
    return { distance, name };
  }
}
