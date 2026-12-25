// Vuelve a generar las rutas de los bots cuando cambia el mapa: node scripts/rutas.mjs
import fs from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { buildZocalo, MAP_SIZE, SPAWN } = await server.ssrLoadModule('/src/zocalo.ts');
  const { Solids } = await server.ssrLoadModule('/src/partida/solidos.ts');
  const { Routes, mapSignature } = await server.ssrLoadModule('/src/partida/rutas.ts');
  const boxes = buildZocalo().filter((box) => box.solid);
  const solids = new Solids(boxes, MAP_SIZE.width, MAP_SIZE.depth);
  const routes = Routes.build(solids, MAP_SIZE.width, MAP_SIZE.depth, { ...SPAWN, verticalSpeed: 0, grounded: true });
  const bytes = routes.encode(mapSignature(boxes));
  fs.writeFileSync('src/partida/rutas.bin', bytes);
  console.log(`${routes.size} puntos, ${(bytes.length / 1024).toFixed(0)} KB`);
} finally {
  await server.close();
}
