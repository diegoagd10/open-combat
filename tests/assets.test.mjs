// A missing model or sound does not stop the match: the game shows boxes or stays silent. So it is checked here.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import test, { after } from 'node:test';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
after(() => server.close());
const load = (name) => server.ssrLoadModule(`/src/${name}.ts`);
const { buildMap } = await load('zocalo');
const { CHARACTERS, WEAPONS } = await load('partida/datos');

function expand(pattern) {
  const [whole, list] = pattern.match(/\{([^{}]*)\}/) ?? [];
  return whole ? list.split(',').flatMap((item) => expand(pattern.replace(whole, item))) : [pattern];
}
// Every path to art/ that the code writes, with its lists of names spelled out.
const used = globSync('src/**/*.ts').flatMap((source) =>
  [...readFileSync(source, 'utf8').matchAll(/'((?:\.\.\/)+art\/[^']+)'/g)].flatMap(([, path]) =>
    expand(path.split('?')[0]).map((pattern) => ({ source, pattern: join(dirname(source), pattern) }))));
const filesOf = (kind) => [...new Set(used.flatMap(({ pattern }) => globSync(pattern)))].filter((path) => kind.test(path)).sort();

test('Every file that the code asks for exists', () => {
  assert(used.length > 0);
  for (const { source, pattern } of used) assert(globSync(pattern).length > 0, `${source} asks for ${pattern}, which does not exist`);
});

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const models = new Map();
async function model(path) {
  if (!models.has(path)) {
    const root = (await io.read(path)).getRoot();
    // Three.js removes these characters from the names.
    const clean = (name) => name.replace(/[[\].:/]/g, '');
    models.set(path, {
      nodes: new Set(root.listNodes().map((node) => clean(node.getName()))),
      clips: new Map(root.listAnimations().map((clip) => [clip.getName(), new Set(clip.listChannels().map((channel) => clean(channel.getTargetNode().getName())))])),
      triangles: root.listMeshes().flatMap((mesh) => mesh.listPrimitives()).reduce((sum, item) => sum + (item.getIndices() ?? item.getAttribute('POSITION')).getCount() / 3, 0),
      pivots: root.listScenes()[0].listChildren().filter((node) => node.getExtras().pivot).map((node) => clean(node.getName())),
    });
  }
  return models.get(path);
}
const has = (found, name, where) => assert(found.has(name), `${where} has no ${name}`);

test('Every model opens and has something to draw', async () => {
  const paths = filesOf(/\.glb$/);
  assert(paths.length > 0);
  for (const path of paths) assert((await model(path)).triangles > 0, `${path} is empty`);
});

test('Every character has the bones, the weapons and the whole list of animations', async () => {
  const suffixes = ['', 'Jaguar', 'Garza'];
  const titles = ['Colibri', 'Jaguar', 'Garza'];
  assert.equal(Object.keys(WEAPONS).length, titles.length, 'A new weapon needs its animations in this list');
  const clips = [
    ...['Apuntar', 'Disparar', 'Recargar'].flatMap((name) => suffixes.map((suffix) => name + suffix)),
    ...titles.flatMap((from) => titles.filter((to) => to !== from).map((to) => `Cambiar${from}Por${to}`)),
    'Reposo', 'Caminar', 'CaminarIzquierda', 'CaminarDerecha', 'Retroceder', 'Trotar', 'Esprintar', 'Agacharse', 'Sigilo',
    'Saltar', 'EsquivarIzquierda', 'EsquivarDerecha', 'LanzarGranada', 'ExplosionFrente', 'ExplosionEspalda',
    'Morir', 'CaerAdelante', 'MorirExplosion', 'Aparecer', 'Victoria', 'Derrota',
  ];
  const nodes = ['Colibri', 'Tambor', 'Arma', 'ArmaGuardada', 'Carga', 'Lejos',
    ...['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'HeadTop_End', 'RightHand', 'LeftHand'].map((bone) => `mixamorig${bone}`)];
  for (const [name, { moves }] of Object.entries(CHARACTERS)) {
    const own = await model(`art/modelos/juego/${name}.glb`);
    const from = await model(`art/modelos/juego/${moves}.glb`);
    for (const node of nodes) has(own.nodes, node, name);
    for (const clip of clips) {
      has(from.clips, clip, `${name}, with the animations of ${moves},`);
      for (const bone of from.clips.get(clip)) if (bone.startsWith('mixamorig')) has(own.nodes, bone, `${name}, for ${clip},`);
    }
  }
});

test('The light characters keep every animation of the full ones', async () => {
  for (const name of new Set(Object.values(CHARACTERS).map(({ moves }) => moves))) {
    const light = await model(`art/modelos/juego/${name}.glb`);
    for (const clip of (await model(`art/modelos/${name}.glb`)).clips.keys()) has(light.clips, clip, `The light ${name}`);
  }
});

test('Every weapon has its muzzle and its magazine', async () => {
  const magazines = { colibri: 'drum', jaguar: 'Cartucho', garza: 'Bateria' };
  for (const name of Object.keys(WEAPONS)) {
    const { nodes, clips } = await model(`art/modelos/${name}.glb`);
    has(nodes, 'SalidaDisparo', name);
    has(nodes, magazines[name], name);
    if (name !== 'colibri') has(clips, 'Disparar', name);
  }
  has((await model('art/modelos/pinata.glb')).nodes, 'Pinata', 'pinata.glb');
});

test('Everything placed on the map has its model, near and far', async () => {
  const { boxes, vehicles, props, kits } = buildMap();
  const names = new Set(filesOf(/\.glb$/).map((path) => basename(path, '.glb')));
  for (const { name } of vehicles) for (const file of [name, `${name}-lejos`]) has(names, file, 'The map');
  for (const { name } of props) has(names, name, 'The map');
  for (const [kit, fixtures] of Object.entries(kits)) {
    for (const suffix of ['', '-lejos']) {
      const { pivots } = await model(`art/models/${kit}/${kit}${suffix}.glb`);
      for (const { name } of fixtures) has(new Set(pivots), name, kit + suffix);
    }
  }
  const boxesOnly = ['vehiculos', 'ofrenda'];
  for (const part of new Set(boxes.map(({ part }) => part))) {
    if (part && !boxesOnly.includes(part)) for (const file of [part, `${part}-lejos`]) has(names, file, 'The map');
  }
});

test('Every sound that the match plays exists and is audio', () => {
  const paths = filesOf(/\.(mp3|wav)$/);
  const names = new Set(paths.map((path) => basename(path).split('.')[0]));
  const played = globSync('src/partida/*.ts').flatMap((source) =>
    [...readFileSync(source, 'utf8').matchAll(/sounds\.(?:play|at|music)\((?:[^'(),]*\? )?'([\w-]+)'(?: : '([\w-]+)')?/g)].flatMap(([, a, b]) => (b ? [a, b] : [a])));
  assert(played.length > 0);
  // The names that the code puts together.
  const composed = [
    ...Object.keys(WEAPONS).flatMap((name) => [name, `recarga-${name}`]),
    ...Object.values(CHARACTERS).flatMap(({ voice }) => [1, 2, 3].map((n) => `dano-${voice}-${n}`)),
    'guardar', 'sacar', 'salto', 'caida', 'esquive-lateral', 'gatillo', 'pasos', 'correr', 'latido', 'zocalo', 'muerte',
    'impacto-muro', 'impacto-madera', 'impacto-metal', 'impacto-personaje', 'intro',
  ];
  for (const name of [...played, ...composed]) has(names, name, 'The sound bank');
  for (const path of paths) {
    const bytes = readFileSync(path);
    const wav = bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WAVE';
    const mp3 = bytes.toString('latin1', 0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
    assert(bytes.length > 500 && (path.endsWith('.wav') ? wav : mp3), `${path} is not audio`);
  }
});
