import path from 'node:path';
import { NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { dequantize, prune } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';

const here = import.meta.dirname;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const FILES = { catedral: 'catedral', sagrario: 'sagrario', 'palacio-nacional': 'palacio-nacional', ayuntamiento: 'ayuntamiento-lejos', 'edificio-gemelo': 'edificio-gemelo-lejos' };

await Promise.all(Object.entries(FILES).map(async ([name, file]) => {
  const document = await io.read(path.join(here, '..', 'models', name, `${file}.glb`));
  for (const texture of document.getRoot().listTextures()) texture.dispose();
  await document.transform(dequantize(), prune({ propertyTypes: [PropertyType.ACCESSOR] }));
  for (const extension of [EXTMeshoptCompression, EXTTextureWebP]) document.createExtension(extension).dispose();
  await io.write(path.join(here, 'source', 'landmarks', `${name}.glb`), document);
}));
