// Reads the triangles of the building models as the game places them (map origin, metres, Y up).
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
export const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

export function triangles(document) {
  const list = [];
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const primitive of mesh.listPrimitives()) {
      const position = primitive.getAttribute('POSITION');
      const index = primitive.getIndices();
      const points = new Float32Array(position.getCount() * 3);
      const p = [];
      for (let i = 0; i < position.getCount(); i++) {
        const [x, y, z] = position.getElement(i, p);
        for (let k = 0; k < 3; k++) points[i * 3 + k] = m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k];
      }
      const count = index ? index.getCount() : position.getCount();
      const order = new Uint32Array(count);
      for (let i = 0; i < count; i++) order[i] = index ? index.getScalar(i) : i;
      list.push({ points, order, material: primitive.getMaterial()?.getName(), node: node.getName() });
    }
  }
  return list;
}

// Separating axis test between a triangle and a box.
export function touches(a, b, c, lo, hi) {
  const h = [0, 1, 2].map((k) => (hi[k] - lo[k]) / 2);
  const [v0, v1, v2] = [a, b, c].map((v) => v.map((n, k) => n - (lo[k] + hi[k]) / 2));
  const apart = (x, y, z) => {
    const p = [v0, v1, v2].map((v) => v[0] * x + v[1] * y + v[2] * z);
    const r = h[0] * Math.abs(x) + h[1] * Math.abs(y) + h[2] * Math.abs(z);
    return Math.min(...p) > r || Math.max(...p) < -r;
  };
  if (apart(1, 0, 0) || apart(0, 1, 0) || apart(0, 0, 1)) return false;
  const edges = [[v0, v1], [v1, v2], [v2, v0]].map(([p, q]) => q.map((n, k) => n - p[k]));
  for (const [x, y, z] of edges) if (apart(0, -z, y) || apart(z, 0, -x) || apart(-y, x, 0)) return false;
  const [e, f] = edges;
  return !apart(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]);
}

// What the model puts inside a box of the map.
export function inside(model, lo, hi) {
  const found = new Map();
  for (const { points, order, material } of model) {
    for (let i = 0; i < order.length; i += 3) {
      const corners = [0, 1, 2].map((k) => order[i + k] * 3);
      let out = false;
      for (let k = 0; k < 3 && !out; k++) {
        const v = corners.map((c) => points[c + k]);
        out = Math.max(...v) < lo[k] || Math.min(...v) > hi[k];
      }
      if (out) continue;
      const [a, b, c] = corners.map((o) => [points[o], points[o + 1], points[o + 2]]);
      if (touches(a, b, c, lo, hi)) found.set(material, (found.get(material) ?? 0) + 1);
    }
  }
  return found;
}

