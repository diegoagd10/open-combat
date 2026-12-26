import ctypes
import math
import os
import sys

import bmesh
import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(HERE, 'source')
LIGHTMAPS = {'arcade': 4096, 'city': 4096, 'ground': 4096}
VERTEX = ('fine', 'far', 'props', 'plants', 'fruit', 'lamps', 'tree')
SAMPLES = int(os.environ.get('SAMPLES', 256))
context = bpy.context


def pick(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    context.view_layer.objects.active = obj


def gather(group):
    members = [o for o in bpy.data.objects if o.type == 'MESH' and o.get('group') == group]
    if group == 'tree':
        return members[1]
    if len(members) == 1:
        return members[0]
    for o in members:
        if o.data.users > 1:
            o.data = o.data.copy()
    bpy.ops.object.select_all(action='DESELECT')
    for o in members:
        o.select_set(True)
    context.view_layer.objects.active = members[0]
    bpy.ops.object.transform_apply()
    bpy.ops.object.join()
    context.object.name = group
    return context.object


def refine(mesh, reach):
    b = bmesh.new()
    b.from_mesh(mesh)
    bmesh.ops.triangulate(b, faces=b.faces[:])
    for _ in range(3):
        longest = [e for e in b.edges if e.calc_length() > reach]
        if not longest:
            break
        bmesh.ops.subdivide_edges(b, edges=longest, cuts=1)
        bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 3])
    bmesh.ops.split_edges(b, edges=[e for e in b.edges if e.is_manifold and e.calc_face_angle(0) > math.radians(48)])
    b.to_mesh(mesh)
    b.free()


def layout(obj):
    mesh = obj.data
    layer = mesh.uv_layers.get('LightMap') or mesh.uv_layers.new(name='LightMap')
    mesh.uv_layers.active = layer
    pick(obj)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(shape_method='AABB', rotate=True, margin_method='FRACTION', margin=0.0006)
    bpy.ops.object.mode_set(mode='OBJECT')


def denoise(pixels):
    lib = ctypes.CDLL('libOpenImageDenoise.so.2')
    ptr = ctypes.c_void_p
    for name in ('oidnNewDevice', 'oidnNewFilter', 'oidnNewBuffer', 'oidnGetBufferData'):
        getattr(lib, name).restype = ptr
    lib.oidnNewBuffer.argtypes = [ptr, ctypes.c_size_t]
    lib.oidnWriteBuffer.argtypes = [ptr, ctypes.c_size_t, ctypes.c_size_t, ptr]
    lib.oidnReadBuffer.argtypes = [ptr, ctypes.c_size_t, ctypes.c_size_t, ptr]
    lib.oidnNewFilter.argtypes = [ptr, ctypes.c_char_p]
    lib.oidnSetFilterImage.argtypes = [ptr, ctypes.c_char_p, ptr, ctypes.c_int] + [ctypes.c_size_t] * 5
    lib.oidnSetFilterBool.argtypes = [ptr, ctypes.c_char_p, ctypes.c_bool]
    for name in ('oidnCommitDevice', 'oidnCommitFilter', 'oidnExecuteFilter'):
        getattr(lib, name).argtypes = [ptr]
    lib.oidnGetDeviceError.argtypes = [ptr, ctypes.POINTER(ctypes.c_char_p)]
    device = lib.oidnNewDevice(0)
    lib.oidnCommitDevice(device)
    h, w, _ = pixels.shape
    data = np.ascontiguousarray(pixels, np.float32)
    source, target = (lib.oidnNewBuffer(device, data.nbytes) for _ in range(2))
    lib.oidnWriteBuffer(source, 0, data.nbytes, data.ctypes.data)
    task = lib.oidnNewFilter(device, b'RTLightmap')
    lib.oidnSetFilterImage(task, b'color', source, 3, w, h, 0, 0, 0)
    lib.oidnSetFilterImage(task, b'output', target, 3, w, h, 0, 0, 0)
    lib.oidnCommitFilter(task)
    lib.oidnExecuteFilter(task)
    message = ctypes.c_char_p()
    if lib.oidnGetDeviceError(device, ctypes.byref(message)):
        raise RuntimeError(message.value)
    out = np.empty_like(data)
    lib.oidnReadBuffer(target, 0, out.nbytes, out.ctypes.data)
    return out


def passes(run):
    sun = bpy.data.objects['sun']
    sun.hide_render = False
    first = run({'INDIRECT'})
    sun.hide_render = True
    second = run({'DIRECT'})
    sun.hide_render = False
    return first + second


def bake_image(obj, size):
    image = bpy.data.images.new('bake', size, size, float_buffer=True, alpha=True)
    for m in obj.data.materials:
        node = m.node_tree.nodes.new('ShaderNodeTexImage')
        node.name = 'bake'
        node.image = image
        m.node_tree.nodes.active = node

    def run(kind):
        pick(obj)
        bpy.ops.object.bake(type='DIFFUSE', pass_filter=kind, target='IMAGE_TEXTURES', margin=12, margin_type='EXTEND', use_clear=True, uv_layer='LightMap')
        data = np.empty(size * size * 4, np.float32)
        image.pixels.foreach_get(data)
        return data.reshape(size, size, 4)[:, :, :3].copy()

    pixels = denoise(np.clip(np.nan_to_num(passes(run)), 0, 60))
    for m in obj.data.materials:
        m.node_tree.nodes.remove(m.node_tree.nodes['bake'])
    bpy.data.images.remove(image)
    return pixels


def bake_vertices(obj):
    mesh = obj.data
    layer = mesh.color_attributes.get('_light') or mesh.color_attributes.new('_light', 'FLOAT_COLOR', 'POINT')

    def run(kind):
        mesh.color_attributes.active_color = mesh.color_attributes['_light']
        pick(obj)
        bpy.ops.object.bake(type='DIFFUSE', pass_filter=kind, target='VERTEX_COLORS')
        data = np.empty(len(mesh.vertices) * 4, np.float32)
        mesh.color_attributes['_light'].data.foreach_get('color', data)
        return data

    data = np.clip(np.nan_to_num(passes(run)), 0, 30).reshape(-1, 4)
    edges = np.empty(len(mesh.edges) * 2, np.int32)
    mesh.edges.foreach_get('vertices', edges)
    edges = edges.reshape(-1, 2)
    for _ in range(2):
        total, count = data.copy(), np.ones(len(data))
        for a, b in ((0, 1), (1, 0)):
            np.add.at(total, edges[:, a], data[edges[:, b]] * 0.5)
            np.add.at(count, edges[:, a], 0.5)
        data = total / count[:, None]
    data[:, 3] = 1
    mesh.color_attributes['_light'].data.foreach_set('color', data.astype(np.float32).ravel())


bpy.ops.wm.open_mainfile(filepath=os.path.join(SOURCE, 'scene.blend'))
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == 'OPTIX'
scene.cycles.device = 'GPU'
scene.cycles.samples = SAMPLES
scene.cycles.max_bounces = 8
scene.cycles.diffuse_bounces = 6
scene.cycles.sample_clamp_indirect = 8
scene.cycles.caustics_reflective = scene.cycles.caustics_refractive = False
scene.render.use_persistent_data = True
glass = bpy.data.materials['glass'].node_tree
clear = glass.nodes.new('ShaderNodeBsdfTransparent')
glass.links.new(clear.outputs[0], glass.nodes['Material Output'].inputs['Surface'])

wanted = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [*LIGHTMAPS, *VERTEX]
objects = {g: gather(g) for g in (*LIGHTMAPS, *VERTEX)}
for g, obj in objects.items():
    if g in ('props', 'lamps'):
        refine(obj.data, 0.2)
for g in LIGHTMAPS:
    layout(objects[g])
    print('BAKED layout', g, flush=True)
for g, obj in objects.items():
    if g not in wanted:
        continue
    if g in LIGHTMAPS:
        np.save(os.path.join(SOURCE, f'light-{g}.npy'), bake_image(obj, LIGHTMAPS[g]).astype(np.float16))
    else:
        bake_vertices(obj)
    print('BAKED', g, len(obj.data.vertices), flush=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SOURCE, 'baked.blend'))
