const N='/home/dagd/projects/open-combat/.claude/worktrees/modos/node_modules/'
const {NodeIO}=await import(N+'@gltf-transform/core/dist/index.js')
const X=await import(N+'@gltf-transform/extensions/dist/index.js')
const F=await import(N+'@gltf-transform/functions/dist/index.js')
const {MeshoptDecoder}=await import(N+'meshoptimizer/meshopt_decoder.mjs'); await MeshoptDecoder.ready
const io=new NodeIO().registerExtensions(X.ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
for(const q of process.argv.slice(2)){const d=await io.read(`tripo/${q}.glb`); await d.transform(F.dequantize()); for(const e of d.getRoot().listExtensionsUsed()) if(e.extensionName==='EXT_meshopt_compression') e.dispose(); await io.write(`tripo/${q}_plano.glb`,d); console.log(q,d.getRoot().listTextures().map(t=>[t.getMimeType(),t.getSize()].join(' ')))}
