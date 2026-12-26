import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, joinPrimitives, prune } from '@gltf-transform/functions';
import sharp from 'sharp';

const PROPS = ['Boca', 'Colibri', 'Gatillo', 'Tambor', 'TamborRepuesto1', 'TamborRepuesto2'];
const SIDE = 4096;
const STRIP = 512;
const WIDTH = SIDE + STRIP;
const PAD = 12;
const [from, to] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const document = await io.read(from);
const root = document.getRoot();
for (const node of root.listNodes()) if (PROPS.includes(node.getName())) node.setMesh(null);

const mesh = root.listNodes().find((node) => node.getSkin() && node.getMesh()).getMesh();
for (const primitive of mesh.listPrimitives()) {
  for (const semantic of primitive.listSemantics()) if (semantic.startsWith('COLOR')) primitive.setAttribute(semantic, null);
}
await document.transform(prune({ keepLeaves: true }), dedup());
const [body, hands] = mesh.listPrimitives();
if (!hands.getMaterial().getName().endsWith('_manos')) throw new Error('The second part should be the hands');

const uv = hands.getAttribute('TEXCOORD_0').clone();
const count = uv.getCount();
const parent = Array.from({ length: count }, (_, i) => i);
const find = (i) => {
  while (parent[i] !== i) i = parent[i] = parent[parent[i]];
  return i;
};
const indices = hands.getIndices().getArray();
for (let i = 0; i < indices.length; i += 3) {
  parent[find(indices[i + 1])] = find(indices[i]);
  parent[find(indices[i + 2])] = find(indices[i]);
}
const islands = new Map();
const pair = [0, 0];
for (let i = 0; i < count; i++) {
  uv.getElement(i, pair);
  const key = find(i);
  const island = islands.get(key) ?? { points: [], x0: 1, y0: 1, x1: 0, y1: 0 };
  island.points.push([i, ...pair]);
  island.x0 = Math.min(island.x0, pair[0]);
  island.x1 = Math.max(island.x1, pair[0]);
  island.y0 = Math.min(island.y0, pair[1]);
  island.y1 = Math.max(island.y1, pair[1]);
  islands.set(key, island);
}
const list = [...islands.values()].sort((a, b) => b.y1 - b.y0 - (a.y1 - a.y0));
function pack(scale) {
  let [x, y, row] = [0, 0, 0];
  for (const island of list) {
    const w = Math.ceil((island.x1 - island.x0) * scale) + PAD * 2;
    const h = Math.ceil((island.y1 - island.y0) * scale) + PAD * 2;
    if (w > STRIP) return false;
    if (x + w > STRIP) [x, y, row] = [0, y + row, 0];
    if (y + h > SIDE) return false;
    Object.assign(island, { x, y, w, h });
    x += w;
    row = Math.max(row, h);
  }
  return true;
}
let scale = SIDE;
while (!pack(scale)) scale *= 0.97;
console.log(`${list.length} islands at ${(scale / SIDE).toFixed(2)} of the body's resolution`);

for (const { points, x0, y0, x, y } of list) {
  for (const [i, u, v] of points) uv.setElement(i, [(SIDE + x + PAD + (u - x0) * scale) / WIDTH, (y + PAD + (v - y0) * scale) / SIDE]);
}
hands.setAttribute('TEXCOORD_0', uv);
const wide = body.getAttribute('TEXCOORD_0').clone();
for (let i = 0; i < wide.getCount(); i++) {
  wide.getElement(i, pair);
  wide.setElement(i, [(pair[0] * SIDE) / WIDTH, pair[1]]);
}
body.setAttribute('TEXCOORD_0', wide);

const [skin, other] = [body.getMaterial(), hands.getMaterial()];
let blank;
function spread(strip) {
  blank ??= Uint8Array.from({ length: STRIP * SIDE }, (_, i) => (strip[i * 3] + strip[i * 3 + 1] + strip[i * 3 + 2] < 75 ? 1 : 0));
  let empty = blank;
  for (let pass = 0; pass < PAD * 2; pass++) {
    const next = Uint8Array.from(empty);
    for (let i = STRIP; i < empty.length - STRIP; i++) {
      if (!empty[i]) continue;
      const near = [i - 1, i + 1, i - STRIP, i + STRIP].filter((j) => !empty[j]);
      if (!near.length) continue;
      for (const c of [0, 1, 2]) strip[i * 3 + c] = near.reduce((sum, j) => sum + strip[j * 3 + c], 0) / near.length;
      next[i] = 0;
    }
    empty = next;
  }
  return strip;
}
for (const get of ['getBaseColorTexture', 'getNormalTexture', 'getMetallicRoughnessTexture']) {
  const texture = skin[get]();
  const base = await sharp(texture.getImage()).removeAlpha().resize(SIDE, SIDE, { fit: 'fill' }).toBuffer();
  const large = Math.round(scale);
  const { data, info } = await sharp(other[get]().getImage()).removeAlpha().resize(large, large, { fit: 'fill' })
    .extend({ top: PAD, bottom: PAD * 2, left: PAD, right: PAD * 2, extendWith: 'copy' }).raw().toBuffer({ resolveWithObject: true });
  const pieces = await Promise.all(list.map(async ({ x0, y0, x, y, w, h }) => ({
    input: await sharp(data, { raw: info }).extract({ left: Math.round(x0 * scale), top: Math.round(y0 * scale), width: w, height: h }).png().toBuffer(),
    left: x,
    top: y,
  })));
  const raw = { width: STRIP, height: SIDE, channels: 3 };
  const strip = await sharp({ create: { ...raw, background: '#000000' } }).composite(pieces).removeAlpha().raw().toBuffer();
  const image = await sharp({ create: { width: WIDTH, height: SIDE, channels: 3, background: '#808080' } })
    .composite([{ input: base, left: 0, top: 0 }, { input: spread(strip), raw, left: SIDE, top: 0 }]).jpeg({ quality: 88 }).toBuffer();
  texture.setImage(image).setMimeType('image/jpeg');
}
hands.setMaterial(skin);
const joined = joinPrimitives([body, hands]);
mesh.removePrimitive(body).removePrimitive(hands).addPrimitive(joined);
await document.transform(prune({ keepLeaves: true }), dedup());
await io.write(to, document);
