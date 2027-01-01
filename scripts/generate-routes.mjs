// Generates the bot routes again when the map changes: node scripts/generate-routes.mjs
import fs from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { buildZocalo, MAP_SIZE, SPAWN } = await server.ssrLoadModule('/src/zocalo.ts');
  const { Solids } = await server.ssrLoadModule('/src/match/solids.ts');
  const { Routes, mapSignature } = await server.ssrLoadModule('/src/match/routes.ts');
  const boxes = buildZocalo().filter((box) => box.solid);
  const solids = new Solids(boxes, MAP_SIZE.width, MAP_SIZE.depth);
  const routes = Routes.build(solids, MAP_SIZE.width, MAP_SIZE.depth, { ...SPAWN, verticalSpeed: 0, grounded: true });
  const bytes = routes.encode(mapSignature(boxes));
  fs.writeFileSync('src/match/routes.bin', bytes);
  console.log(`${routes.size} points, ${(bytes.length / 1024).toFixed(0)} KB`);
} finally {
  await server.close();
}
