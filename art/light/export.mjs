import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const root = path.join(import.meta.dirname, '../..');
const source = path.join(import.meta.dirname, 'source');
await mkdir(source, { recursive: true });
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium' });
try {
  const page = await browser.newPage();
  await page.route('**/blank', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Export</title>' }));
  await page.goto(new URL('blank', server.resolvedUrls.local[0]).href);
  await page.exposeFunction('save', (name, text) => writeFile(path.join(source, name), Buffer.from(text, 'base64')));
  const counts = await page.evaluate(async () => {
    const [{ World, ModelLoader }, { buildMap }, THREE] = await Promise.all([
      import('/src/mundo.ts'), import('/src/zocalo.ts'), import('/node_modules/three/build/three.module.js'),
    ]);
    const world = new World(buildMap(), 'Ultra');
    await world.load(new ModelLoader(1024), () => {});
    const portales = world.buildings.find(({ far }) => far.model.name.startsWith('portales'));
    portales.near ??= await portales.detail(async () => {});
    const positions = [];
    const colors = [];
    const middle = new THREE.Vector3();
    const corner = [0, 1, 2].map(() => new THREE.Vector3());
    const pixels = new Map();
    const read = (texture) => {
      if (!texture) return;
      if (pixels.has(texture)) return pixels.get(texture);
      const { image } = texture;
      let { width, height, data } = image;
      if (!data) {
        const paint = new OffscreenCanvas(width, height).getContext('2d');
        paint.drawImage(image, 0, 0);
        ({ data } = paint.getImageData(0, 0, width, height));
      }
      const picture = { width, height, data };
      pixels.set(texture, picture);
      return picture;
    };
    const linear = (value) => (value / 255) ** 2.2;
    const wrap = (value) => value - Math.floor(value);
    const add = ({ geometry, material }, matrix) => {
      const { position, uv, color, tile, glow, finish } = geometry.attributes;
      const picture = read(material.map);
      const index = geometry.index;
      const count = index?.count ?? position.count;
      for (let i = 0; i < count; i += 3) {
        const ids = [0, 1, 2].map((k) => index ? index.getX(i + k) : i + k);
        ids.forEach((id, k) => corner[k].fromBufferAttribute(position, id).applyMatrix4(matrix));
        middle.copy(corner[0]).add(corner[1]).add(corner[2]).divideScalar(3);
        if (middle.x > 72 || middle.z < 30 || middle.z > 146) continue;
        if (glow && glow.getX(ids[0]) + glow.getY(ids[0]) + glow.getZ(ids[0]) > 0.05) continue;
        if (material.emissive.r + material.emissive.g + material.emissive.b > 0.05 && !glow) continue;
        const tint = [material.color.r, material.color.g, material.color.b];
        if (color) ['getX', 'getY', 'getZ'].forEach((get, k) => { tint[k] *= (color[get](ids[0]) + color[get](ids[1]) + color[get](ids[2])) / 3; });
        if (picture && uv && !(tile && tile.getZ(ids[0]) === 0)) {
          const sum = [0, 0, 0];
          let seen = 0;
          for (const [a, b] of [[0.33, 0.33], [0.7, 0.15], [0.15, 0.7], [0.15, 0.15], [0.5, 0.25], [0.25, 0.5]]) {
            let u = uv.getX(ids[0]) * a + uv.getX(ids[1]) * b + uv.getX(ids[2]) * (1 - a - b);
            let v = uv.getY(ids[0]) * a + uv.getY(ids[1]) * b + uv.getY(ids[2]) * (1 - a - b);
            u = wrap(u);
            v = wrap(v);
            if (tile) {
              u = tile.getX(ids[0]) + u * tile.getZ(ids[0]);
              v = tile.getY(ids[0]) + v * tile.getW(ids[0]);
            }
            const at = 4 * (Math.min(picture.height - 1, Math.floor(v * picture.height)) * picture.width + Math.min(picture.width - 1, Math.floor(u * picture.width)));
            if (finish && picture.data[at + 3] / 255 < finish.getZ(ids[0])) continue;
            seen++;
            for (let k = 0; k < 3; k++) sum[k] += linear(picture.data[at + k]);
          }
          if (seen < 3) continue;
          for (let k = 0; k < 3; k++) tint[k] *= sum[k] / seen;
        }
        for (const { x, y, z } of corner) positions.push(x, y, z);
        colors.push(...tint);
      }
    };
    const still = (mesh) => mesh.material?.isMeshStandardMaterial && !mesh.material.transparent;
    for (const { near, far } of world.buildings) {
      const { model } = near ?? far;
      model.updateMatrixWorld(true);
      model.traverse((node) => {
        if (node.isMesh && still(node)) add(node, node.matrixWorld);
      });
    }
    const matrix = new THREE.Matrix4();
    for (const { places, near } of world.flocks) {
      if (!still(near)) continue;
      for (const place of places) add(near, matrix.multiplyMatrices(place.matrix, near.userData.base));
    }
    const lamps = world.sources.map(([x, y, z, color = 0xffa451, power = 26]) => [x, y, z, ...new THREE.Color(color).toArray(), power]);
    const send = async (name, data) => {
      const reader = new FileReader();
      reader.readAsDataURL(new Blob([data]));
      await new Promise((resolve) => { reader.onload = resolve; });
      await window.save(name, reader.result.split(',')[1]);
    };
    await send('positions.bin', new Float32Array(positions));
    await send('colors.bin', new Float32Array(colors));
    await send('lamps.json', JSON.stringify(lamps));
    return { triangles: positions.length / 9, lamps: lamps.length };
  });
  console.log(counts);
} finally {
  await browser.close();
  await server.close();
}
