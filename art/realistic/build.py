import os
import sys

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit
import scene

bpy.ops.wm.read_factory_settings(use_empty=True)
context = bpy.context
world = bpy.data.worlds.new('sky')
context.scene.world = world
world.use_nodes = True
nodes = world.node_tree.nodes
sky = nodes.new('ShaderNodeTexEnvironment')
sky.image = bpy.data.images.load(os.path.join(kit.SOURCE, 'hdri', 'palermo_square', 'palermo_square.hdr'))
world.node_tree.links.new(sky.outputs['Color'], nodes['Background'].inputs['Color'])
lamp = bpy.data.lights.new('sun', 'SUN')
lamp.energy = 9
lamp.color = (1.0, 0.8, 0.6)
lamp.angle = 0.0093
sun = bpy.data.objects.new('sun', lamp)
sun.rotation_euler = scene.SUN.to_track_quat('Z', 'Y').to_euler()
context.scene.collection.objects.link(sun)

scene.compose()
for obj in list(bpy.data.objects):
    if obj.type == 'MESH' and 'color' in obj:
        for slot in obj.material_slots:
            color = tuple(obj['color'])
            name = f'glaze-{slot.material.name}-' + '-'.join(f'{c:.2f}' for c in color)
            m = bpy.data.materials.get(name)
            if not m:
                m = slot.material.copy()
                m.name = name
                bsdf = m.node_tree.nodes['Principled BSDF']
                for link in list(bsdf.inputs['Base Color'].links):
                    m.node_tree.links.remove(link)
                bsdf.inputs['Base Color'].default_value = (*color, 1)
            slot.link = 'DATA'
            slot.material = m

for name in ('pane',):
    bsdf = bpy.data.materials[name].node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (0.02, 0.022, 0.025, 1)
    bsdf.inputs['Roughness'].default_value = 0.06
os.makedirs(os.path.join(HERE, 'source'), exist_ok=True)
scene.library.save(os.path.join(HERE, 'solids.json'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'source', 'scene.blend'))
for o in bpy.data.objects:
    if o.type == 'MESH' and o.get('group') in ('arcade', 'city', 'ground', 'fine', 'far'):
        print('BUILT', o.name, len(o.data.polygons))
groups = {}
for o in bpy.data.objects:
    if o.type == 'MESH':
        g = groups.setdefault(o.get('group'), [0, 0])
        g[0] += 1
        g[1] += len(o.data.polygons)
print('BUILT', groups)
