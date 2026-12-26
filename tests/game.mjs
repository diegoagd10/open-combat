// Keep the engine-specific setup here. Scenarios speak in seconds and player actions.
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, logLevel: 'error' });
const load = name => server.ssrLoadModule('/src/' + name + '.ts');
const { Match, TICK } = await load('partida/partida');
const { Routes } = await load('partida/rutas');
const { Solids } = await load('partida/solidos');
const { buildZocalo, MAP_SIZE } = await load('zocalo');
await server.close();

const { routes } = Routes.decode(Uint8Array.from(readFileSync('src/partida/rutas.bin')).buffer);
const boxes = buildZocalo().filter(box => box.solid);
const world = extra => new Solids([...boxes, ...extra], MAP_SIZE.width, MAP_SIZE.depth);
const arena = world([]);
const wall = { x: 96, y: 2, z: 125, width: 6, height: 4, depth: 0.5, yaw: 0, solid: true };

export function game({ seed = 7919, cover = false, bots = false, size = 1, lives = 1,
  difficulty = 'Normal', south = false, weapons = ['colibri', 'jaguar'], character } = {}) {
  let state = seed;
  const random = () => (state = state * 48271 % 2147483647) / 2147483647;
  const match = new Match(cover ? world([wall]) : arena, routes,
    { random, team: 'red', character, weapons, difficulty, south, size, lives, human: !bots });
  const player = match.player;
  const target = match.team('serpiente')[0];
  if (!bots) match.brains.clear();
  let downs = 0;
  let shots = 0;
  function advance(seconds, actions = {}) {
    if (!bots) Object.assign(player.intent, { fire: false, forward: 0, reload: false }, actions);
    for (let i = 0; i < Math.round(seconds / TICK) && match.phase !== 'over'; i++) {
      match.step();
      for (const event of match.events) {
        if (event.type === 'down') downs++;
        if (event.type === 'shot' && event.shooter === player) shots++;
      }
      match.events = [];
    }
  }
  function lineup() {
    player.place(96, 0.15, 128, 0);
    target.place(96, 0.15, 122, Math.PI);
    match.aimFrom = { origin: player.eye, direction: [0, -0.08, -Math.sqrt(1 - 0.08 ** 2)] };
  }
  if (!bots) lineup();
  return {
    advance,
    get phase() { return match.phase; },
    get position() { return player.spot; },
    get ammo() { return player.ammo[player.slot]; },
    get shots() { return shots; },
    get downs() { return downs; },
    get enemy() { return { health: target.health, lives: target.lives, alive: target.alive }; },
    get winner() { return match.winner; },
    get roster() {
      return match.fighters.map(({ team, character, lives, alive, health, spot }) => ({ team, character, lives, alive, health, spot }));
    },
  };
}

export { Match, TICK, arena, routes };
