import json
import math
import os
import time

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(HERE, 'source')
SAMPLES = int(os.environ.get('SAMPLES', 512))
AREA = json.load(open(os.path.join(HERE, 'area.json')))
CELL = AREA['cell']
ORIGIN = np.array(AREA['origin'], float)
NX, NY, NZ = (round(s / CELL) for s in AREA['size'])
FACES = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]
MOON = np.array([-70, 110, 60], float)
MOON_COLOR = np.array([0.337, 0.474, 1.0]) * 1.535
SKY = (0.09, 0.115, 0.22)
LAMP_REACH = 17
LAMP_FALLOFF = 1.5


def to_blender(points):
    return np.stack([points[..., 0], -points[..., 2], points[..., 1]], -1)


def mesh_object(name, points, faces_per, material):
    count = len(points) // faces_per
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(points))
    mesh.vertices.foreach_set('co', points.astype(np.float32).ravel())
    mesh.loops.add(len(points))
    mesh.loops.foreach_set('vertex_index', np.arange(len(points), dtype=np.int32))
    mesh.polygons.add(count)
    mesh.polygons.foreach_set('loop_start', np.arange(count, dtype=np.int32) * faces_per)
    mesh.update(calc_edges=True)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def diffuse(name, attribute=None):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    nodes.clear()
    shader = nodes.new('ShaderNodeBsdfDiffuse')
    shader.inputs['Color'].default_value = (0.8, 0.8, 0.8, 1)
    out = nodes.new('ShaderNodeOutputMaterial')
    material.node_tree.links.new(shader.outputs[0], out.inputs[0])
    if attribute:
        tint = nodes.new('ShaderNodeAttribute')
        tint.attribute_name = attribute
        material.node_tree.links.new(tint.outputs['Color'], shader.inputs['Color'])
    return material


def build_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    points = np.fromfile(os.path.join(SOURCE, 'positions.bin'), np.float32).reshape(-1, 3)
    colors = np.fromfile(os.path.join(SOURCE, 'colors.bin'), np.float32).reshape(-1, 3)
    town = mesh_object('town', to_blender(points), 3, diffuse('town', 'tint'))
    layer = town.data.attributes.new('tint', 'FLOAT_COLOR', 'FACE')
    layer.data.foreach_set('color', np.c_[np.clip(colors, 0, 0.8), np.ones(len(colors))].astype(np.float32).ravel())
    lamps = []
    for x, y, z, r, g, b, power in json.load(open(os.path.join(SOURCE, 'lamps.json'))):
        near = [max(ORIGIN[k] - v, 0, v - ORIGIN[k] - AREA['size'][k]) for k, v in enumerate((x, y, z))]
        if math.hypot(*near) > LAMP_REACH:
            continue
        data = bpy.data.lights.new('lamp', 'POINT')
        data.energy = 4 * math.pi * power * LAMP_FALLOFF
        data.color = (r, g, b)
        data.shadow_soft_size = 0.1
        obj = bpy.data.objects.new('lamp', data)
        obj.location = to_blender(np.array([x, y, z]))
        bpy.context.collection.objects.link(obj)
        lamps.append(obj)
    sun = bpy.data.lights.new('moon', 'SUN')
    sun.energy = 1
    sun.color = MOON_COLOR
    moon = bpy.data.objects.new('moon', sun)
    moon.rotation_mode = 'QUATERNION'
    moon.rotation_quaternion = Vector(to_blender(MOON)).to_track_quat('Z', 'Y')
    bpy.context.collection.objects.link(moon)
    world = bpy.data.worlds.new('night')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (*SKY, 1)
    scene.world = world
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == 'OPTIX'
    scene.cycles.device = 'GPU'
    scene.cycles.samples = SAMPLES
    scene.cycles.max_bounces = scene.cycles.diffuse_bounces = 6
    scene.cycles.sample_clamp_indirect = 6
    scene.render.use_persistent_data = True
    return points, lamps, moon, world


def centers():
    k, j, i = np.meshgrid(np.arange(NY), np.arange(NZ), np.arange(NX), indexing='ij')
    return ORIGIN + (np.stack([i, k, j], -1).reshape(-1, 3) + 0.5) * CELL


def probe_object(at, face):
    way = to_blender(np.array(face, float))
    side = np.array([way[2], way[0], way[1]])
    up = np.cross(way, side)
    middle = to_blender(at)[:, None, :]
    corners = np.array([-side - up, side - up, side + up, -side + up]) * 0.01
    obj = mesh_object('probes', (middle + corners).reshape(-1, 3), 4, diffuse('probes'))
    layer = obj.data.uv_layers.new(name='UV')
    column = np.arange(len(at)) % NX
    row = np.arange(len(at)) // NX
    square = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
    uv = np.stack([column, row], -1)[:, None, :] + square
    layer.data.foreach_set('uv', (uv / [NX, NZ * NY]).astype(np.float32).ravel())
    for ray in ('diffuse', 'glossy', 'transmission', 'shadow', 'volume_scatter'):
        setattr(obj, f'visible_{ray}', False)
    return obj


def bake(obj, kinds):
    image = bpy.data.images.new('bake', NX, NZ * NY, float_buffer=True, alpha=True)
    nodes = obj.data.materials[0].node_tree.nodes
    node = nodes.new('ShaderNodeTexImage')
    node.image = image
    nodes.active = node
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type='DIFFUSE', pass_filter=kinds, target='IMAGE_TEXTURES', margin=0, use_clear=True)
    pixels = np.empty(NX * NZ * NY * 4, np.float32)
    image.pixels.foreach_get(pixels)
    nodes.remove(node)
    bpy.data.images.remove(image)
    return np.nan_to_num(pixels.reshape(-1, 4)[:, :3])


def free_reach(tree, at, face):
    way = Vector(face)
    result = np.zeros(len(at), np.int8)
    for n, point in enumerate(at):
        _, normal, _, distance = tree.ray_cast(Vector(point), way, 2.5)
        if normal is not None and (distance < 0.42 or normal.dot(way) > 0.2):
            result[n] = 1
    return result


started = time.time()
points, lamps, moon, world = build_scene()
tree = BVHTree.FromPolygons(points.tolist(), np.arange(len(points)).reshape(-1, 3).tolist())
at = centers()
print('BAKED scene', len(at), len(lamps), round(time.time() - started), flush=True)
unblocked = np.zeros((6, len(at), 3))
for lamp in lamps:
    x, y, z = lamp.location
    gap = np.array([x, z, -y]) - at
    far = np.maximum((gap ** 2).sum(-1), 0.01)
    power = np.array(lamp.data.color) * lamp.data.energy / (4 * math.pi) / math.pi
    for f, face in enumerate(FACES):
        unblocked[f] += np.maximum(gap @ np.array(face, float), 0)[:, None] / far[:, None] ** 1.5 * power
out = {name: np.empty((6, len(at), 3), np.float32) for name in ('indirect', 'sky', 'lamps')}
blocked = np.empty((6, len(at)), np.int8)
dark = world.node_tree.nodes['Background'].inputs[1]
for f, face in enumerate(FACES):
    obj = probe_object(at, face)

    def show(sky, light, shine):
        dark.default_value = sky
        moon.hide_render = not light
        for lamp in lamps:
            lamp.hide_render = not shine

    show(1, True, True)
    out['indirect'][f] = bake(obj, {'INDIRECT'})
    show(1, False, False)
    out['sky'][f] = bake(obj, {'DIRECT'})
    show(0, False, True)
    out['lamps'][f] = bake(obj, {'DIRECT'})
    bpy.data.objects.remove(obj)
    blocked[f] = free_reach(tree, at, face)
    print('BAKED face', f, round(time.time() - started), flush=True)
np.savez(os.path.join(SOURCE, 'bake.npz'), unblocked=unblocked.astype(np.float32), blocked=blocked, **out)
