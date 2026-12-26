import json
import os
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(HERE, 'source')
sys.path.insert(0, HERE)
from kit import TILES

VERTEX_RANGE = 16.0
bpy.ops.wm.open_mainfile(filepath=os.path.join(SOURCE, 'baked.blend'))
ranges = {'vertex': VERTEX_RANGE}
for g in ('arcade', 'city', 'ground'):
    light = np.load(os.path.join(SOURCE, f'light-{g}.npy')).astype(np.float32)
    ranges[g] = float(np.percentile(light.max(-1), 99.95))
    share = np.clip(light / ranges[g], 0, 1)
    coded = np.where(share <= 0.0031308, share * 12.92, 1.055 * np.power(np.maximum(share, 1e-8), 1 / 2.4) - 0.055)
    noise = np.random.default_rng(1).random(coded.shape, np.float32) - 0.5
    np.clip(coded[::-1] * 255 + noise[::-1] + 0.5, 0, 255).astype(np.uint8).tofile(os.path.join(SOURCE, f'light-{g}.rgb'))
with open(os.path.join(HERE, 'game', 'light.json'), 'w') as f:
    json.dump(ranges, f)

for m in list(bpy.data.materials):
    if m.name in TILES or m.name in ('pane', 'dark', 'glass', 'poster') or m.name.startswith('paper'):
        color = m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:]
        m.node_tree.nodes.clear()
        out = m.node_tree.nodes.new('ShaderNodeOutputMaterial')
        bsdf = m.node_tree.nodes.new('ShaderNodeBsdfPrincipled')
        bsdf.inputs['Base Color'].default_value = color
        m.node_tree.links.new(bsdf.outputs[0], out.inputs['Surface'])
for o in list(bpy.data.objects):
    if o.type != 'MESH' or o.get('group') == 'blockers':
        bpy.data.objects.remove(o)
seen = set()
for o in bpy.data.objects:
    mesh = o.data
    o.vertex_groups.clear()
    if mesh.name in seen:
        continue
    seen.add(mesh.name)
    light = mesh.color_attributes.get('_light')
    if light:
        data = np.empty(len(light.data) * 4, np.float32)
        light.data.foreach_get('color', data)
        data = np.sqrt(np.clip(data / VERTEX_RANGE, 0, 1))
        light.data.foreach_set('color', data)
    for layer in list(mesh.uv_layers)[2:]:
        mesh.uv_layers.remove(layer)
    if 'LightMap' in mesh.uv_layers:
        mesh.uv_layers['UVMap'].active_render = True
for o in bpy.data.objects:
    print('TRIANGLES', o.name, sum(p.loop_total - 2 for p in o.data.polygons))
bpy.ops.export_scene.gltf(
    filepath=os.path.join(SOURCE, 'scene.glb'), export_format='GLB', export_yup=True, export_apply=False,
    export_attributes=True, export_vertex_color='NAME', export_vertex_color_name='Tint', export_all_vertex_colors=False,
    export_extras=False, export_animations=False, export_image_format='AUTO')
