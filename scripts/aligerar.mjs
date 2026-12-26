// Extracts from the Blender models the light copies that the match uses.
// Run it again when a character or a weapon changes: node scripts/aligerar.mjs [name...]
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join, meshopt, prune, resample, simplifyPrimitive, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const FROM = 'art/modelos';
const TO = `${FROM}/juego`;
const NEAR_BODY = 22500;
const FAR_BODY = 6000;
const FAR_WEAPON = 3000;
const MOVES = ['luz', 'patron'];
const only = process.argv.slice(2);
const wanted = (name) => !only.length || only.includes(name);
const PROPS = ['Boca', 'Colibri', 'Gatillo', 'Tambor', 'TamborRepuesto1', 'TamborRepuesto2'];

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
fs.mkdirSync(TO, { recursive: true });

const triangles = (mesh) => mesh.listPrimitives().reduce((sum, item) => sum + item.getIndices().getCount() / 3, 0);
const pack = (size) => [
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 82 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 10 }),
];

for (const name of [...MOVES, 'capitan', 'cuervo', 'compa', 'comandante'].filter(wanted)) {
  const document = await io.read(`${FROM}/${name}.glb`);
  const root = document.getRoot();
  for (const node of root.listNodes()) if (PROPS.includes(node.getName())) node.setMesh(null);
  for (const animation of root.listAnimations()) {
    for (const channel of animation.listChannels()) {
      if (MOVES.includes(name) && !still(channel)) continue;
      channel.getSampler().dispose();
      channel.dispose();
    }
    if (!animation.listChannels().length) animation.dispose();
  }
  await document.transform(prune({ keepLeaves: true }), dedup(), weld());
  const body = root.listNodes().find((node) => node.getSkin() && node.getMesh());
  const heavy = triangles(body.getMesh());
  if (heavy > NEAR_BODY) {
    for (const primitive of body.getMesh().listPrimitives()) simplifyPrimitive(primitive, { simplifier: MeshoptSimplifier, ratio: NEAR_BODY / heavy, error: 0.002 });
  }
  const far = document.createMesh('Lejos');
  const ratio = FAR_BODY / triangles(body.getMesh());
  for (const primitive of body.getMesh().listPrimitives()) {
    const copy = primitive.clone();
    simplifyPrimitive(copy, { simplifier: MeshoptSimplifier, ratio, error: 0.05 });
    far.addPrimitive(copy);
  }
  const twin = document.createNode('Lejos').setMesh(far).setSkin(body.getSkin()).setMatrix(body.getMatrix());
  const parent = body.getParentNode();
  if (parent) parent.addChild(twin);
  else root.listScenes()[0].addChild(twin);
  await document.transform(resample(), prune({ keepLeaves: true }), ...pack(2048));
  await io.write(`${TO}/${name}.glb`, document);
  report(name, triangles(far), triangles(body.getMesh()));
}

for (const name of ['colibri', 'jaguar', 'garza'].filter(wanted)) {
  const document = await io.read(`${FROM}/${name}.glb`);
  const root = document.getRoot();
  for (const animation of root.listAnimations()) animation.dispose();
  await document.transform(prune(), flatten(), join(), weld());
  const meshes = root.listMeshes();
  const total = meshes.reduce((sum, mesh) => sum + triangles(mesh), 0);
  for (const mesh of meshes) {
    for (const primitive of mesh.listPrimitives()) {
      simplifyPrimitive(primitive, { simplifier: MeshoptSimplifier, ratio: FAR_WEAPON / total, error: 0.05 });
    }
  }
  await document.transform(prune(), ...pack(512));
  await io.write(`${TO}/${name}-lejos.glb`, document);
  report(`${name}-lejos`, meshes.reduce((sum, mesh) => sum + triangles(mesh), 0));
}

function still(channel) {
  const node = channel.getTargetNode();
  const path = channel.getTargetPath();
  if (!node.getName().startsWith('mixamorig') || path === 'rotation') return false;
  const rest = path === 'scale' ? node.getScale() : node.getTranslation();
  const values = channel.getSampler().getOutput().getArray();
  return values.every((value, i) => Math.abs(value - rest[i % 3]) < 1e-4);
}

function report(name, far, near) {
  const size = fs.statSync(`${TO}/${name}.glb`).size / 1e6;
  console.log(`${name}: ${size.toFixed(2)} MB, ${Math.round(far)} triangles from afar${near ? `, ${Math.round(near)} up close` : ''}`);
}
