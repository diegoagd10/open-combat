import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Logger, NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const here = import.meta.dirname;
const source = path.join(here, 'source');
const game = path.join(here, 'game');
await mkdir(path.join(game, 'textures'), { recursive: true });

const light = ['arcade', 'city', 'ground'].map(async (name) => {
  const data = await readFile(path.join(source, `light-${name}.rgb`));
  const size = Math.sqrt(data.length / 3);
  await sharp(data, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 93, smartSubsample: true }).toFile(path.join(game, `light-${name}.webp`));
});

const tiles = {
  stone: 'grey_plaster_02', plaster: 'red_plaster_weathered', ochre: 'rough_plaster_broken', tezontle: 'volcanic_rock_tiles',
  floor: 'floor_tiles_06', cobble: 'cobblestone_floor_08', paving: 'large_floor_tiles_02', planks: 'wood_planks',
  timber: 'wood_planks_dirt', canvas: 'rough_linen', iron: 'rusty_metal_04', cream: 'plastered_wall_04',
};
const surfaces = Object.entries(tiles).flatMap(([name, folder]) => Object.entries({ diff: 86, nor: 90, arm: 82 }).map(([map, quality]) =>
  sharp(path.join(source, 'textures', folder, `${map}.jpg`)).webp({ quality, smartSubsample: true }).toFile(path.join(game, 'textures', `${name}-${map}.webp`))));

async function sky() {
  const { width, height } = JSON.parse(await readFile(path.join(game, 'sky.json'), 'utf8'));
  const data = await readFile(path.join(source, 'sky.rgb'));
  await sharp(data, { raw: { width, height, channels: 3 } }).webp({ quality: 90, smartSubsample: true }).toFile(path.join(game, 'sky.webp'));
}

async function scene() {
  await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  io.setLogger(new Logger(Logger.Verbosity.ERROR));
  const document = await io.read(path.join(source, 'scene.glb'));
  await document.transform(
    dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.TEXTURE] }), prune({ keepAttributes: true, keepSolidTextures: true }), weld(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 86 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeTexcoord: 16, quantizeNormal: 10, quantizeColor: 8, quantizeGeneric: 12 }),
  );
  await writeFile(path.join(game, 'scene.glb'), await io.writeBinary(document));
}
await Promise.all([...light, ...surfaces, sky(), scene()]);
