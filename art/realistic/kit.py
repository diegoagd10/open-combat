import json
import math
import os
import random

import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
SOURCE = os.path.join(HERE, 'source')
SKY = os.path.join(SOURCE, 'hdri', 'kloppenheim_07_puresky', 'kloppenheim_07_puresky.hdr')
SKY_POWER = 0.03
TILES = {
    'stone': ('grey_plaster_02', 1.6), 'trim': ('grey_plaster_02', 1.3), 'plaster': ('red_plaster_weathered', 2.4),
    'ochre': ('rough_plaster_broken', 2.2), 'tezontle': ('volcanic_rock_tiles', 1.9), 'floor': ('floor_tiles_06', 2.4),
    'cobble': ('cobblestone_floor_08', 2.0), 'paving': ('large_floor_tiles_02', 3.0), 'planks': ('wood_planks', 1.5),
    'timber': ('wood_planks_dirt', 1.6), 'canvas': ('rough_linen', 0.4), 'iron': ('rusty_metal_04', 2.0),
    'cream': ('plastered_wall_04', 3.2), 'shutter': ('rusty_metal_04', 2.0),
}
TINTS = {
    'stone': (1.0, 0.93, 0.84), 'trim': (1.05, 1.0, 0.92), 'plaster': (0.92, 0.72, 0.62), 'ochre': (0.95, 0.88, 0.78),
    'tezontle': (1.45, 0.72, 0.6), 'floor': (1, 1, 1), 'cobble': (0.72, 0.71, 0.7), 'paving': (1.15, 1.08, 1.0),
    'planks': (0.55, 0.42, 0.34), 'timber': (0.75, 0.6, 0.5), 'canvas': (1, 1, 1), 'iron': (0.05, 0.055, 0.06),
    'cream': (1.25, 1.12, 0.92), 'shutter': (0.45, 0.6, 0.55),
}


GLOW = {
    'glow_warm': ((1.0, 0.56, 0.22), 22), 'neon_pink': ((1.0, 0.03, 0.28), 26), 'neon_cyan': ((0.03, 0.62, 1.0), 26), 'neon_white': ((1.0, 0.86, 0.68), 16),
    'sign_box': ((0.95, 0.8, 0.55), 1.5), 'sign_neon': ((1.0, 0.22, 0.2), 1.3), 'sign_green': ((0.08, 1.0, 0.3), 3),
    'window_warm': ((1.0, 0.6, 0.28), 0.5), 'window_cold': ((0.5, 0.7, 1.0), 0.3), 'landmark_window': ((1.0, 0.55, 0.22), 0.5),
}


def to_blender(p):
    return (p[0], -p[2], p[1])


def image(path, data=False):
    img = bpy.data.images.load(path, check_existing=True)
    if data:
        img.colorspace_settings.name = 'Non-Color'
    return img


def material(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    bsdf = nodes['Principled BSDF']
    if name in TILES:
        folder = os.path.join(SOURCE, 'textures', TILES[name][0])
        diff = nodes.new('ShaderNodeTexImage')
        diff.image = image(os.path.join(folder, 'diff.jpg'))
        mix = nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1
        links.new(diff.outputs['Color'], mix.inputs[6])
        mix.inputs[7].default_value = (*TINTS[name], 1)
        paint = nodes.new('ShaderNodeVertexColor')
        paint.layer_name = 'Tint'
        both = nodes.new('ShaderNodeMix')
        both.data_type = 'RGBA'
        both.blend_type = 'MULTIPLY'
        both.inputs['Factor'].default_value = 1
        links.new(mix.outputs[2], both.inputs[6])
        links.new(paint.outputs['Color'], both.inputs[7])
        links.new(both.outputs[2], bsdf.inputs['Base Color'])
        bsdf.inputs['Roughness'].default_value = 0.8
    elif name == 'glass':
        bsdf.inputs['Base Color'].default_value = (1, 1, 1, 1)
        bsdf.inputs['Roughness'].default_value = 0.02
        bsdf.inputs['Transmission Weight'].default_value = 1
    elif name in GLOW:
        color, strength = GLOW[name]
        bsdf.inputs['Base Color'].default_value = (0.02, 0.02, 0.02, 1)
        bsdf.inputs['Emission Color'].default_value = (*color, 1)
        bsdf.inputs['Emission Strength'].default_value = strength
    elif name == 'bills':
        bsdf.inputs['Base Color'].default_value = (0.4, 0.34, 0.26, 1)
    elif name == 'dark':
        bsdf.inputs['Base Color'].default_value = (0.02, 0.018, 0.016, 1)
    elif name.startswith('paper'):
        color = {'paper0': (0.85, 0.04, 0.22), 'paper1': (0.02, 0.5, 0.55), 'paper2': (0.95, 0.42, 0.02), 'paper3': (0.4, 0.05, 0.55), 'paper4': (0.2, 0.6, 0.08)}[name]
        bsdf.inputs['Base Color'].default_value = (*color, 1)
    return m


class Builder:
    def __init__(self, name):
        self.name = name
        self.points, self.normals, self.uvs, self.tints = [], [], [], []
        self.faces, self.slots, self.materials = [], [], []
        self.random = random.Random(name)

    def slot(self, mat):
        if mat not in self.materials:
            self.materials.append(mat)
        return self.materials.index(mat)

    def add(self, points, normals, faces, mat, tint=None, frame=None, vary=0.0, turn=False, uvs=None):
        base = len(self.points)
        if frame is not None:
            points = [frame.point(p) for p in points]
            normals = [frame.vector(n) for n in normals]
        shift = (self.random.random(), self.random.random()) if vary else (0, 0)
        if tint is None:
            level = 1 + self.random.uniform(-vary, vary)
            warm = self.random.uniform(-vary, vary) * 0.3
            tint = (level * (1 + warm), level, level * (1 - warm))
        size = TILES[mat][1] if mat in TILES else 1
        for i, (p, n) in enumerate(zip(points, normals)):
            self.points.append(to_blender(p))
            self.normals.append(to_blender(n))
            self.tints.append((*tint, 1))
            if uvs:
                self.uvs.append(uvs[i])
        s = self.slot(mat)
        for f in faces:
            corner = []
            a, b, c = (np.array(points[f[k]]) for k in (0, 1, 2))
            n = np.cross(b - a, c - a)
            mean = np.sum([normals[i] for i in f], axis=0)
            if np.dot(n, mean) < 0:
                f = f[::-1]
            axis = int(np.argmax(np.abs(mean)))
            self.faces.append([base + i for i in f])
            self.slots.append(s)
            for i in f:
                x, y, z = points[i]
                u, v = ((z, y), (x, -z), (x, y))[axis]
                if turn:
                    u, v = v, u
                corner.append((u / size + shift[0], v / size + shift[1]))
            self.faces[-1] = (self.faces[-1], [uvs[i] for i in f] if uvs else corner)

    def quad(self, corners, normal, mat, **options):
        self.add(corners, [normal] * len(corners), [tuple(range(len(corners)))], mat, **options)

    def hexa(self, corners, mat, bevel=0.0, skip=(), **options):
        P = np.array(corners, float).reshape(2, 2, 2, 3)

        def at(r, s, t):
            q = P[0] * (1 - r) + P[1] * r
            q = q[0] * (1 - s) + q[1] * s
            return q[0] * (1 - t) + q[1] * t

        center = at(0.5, 0.5, 0.5)
        length = [np.linalg.norm(at(1, .5, .5) - at(0, .5, .5)), np.linalg.norm(at(.5, 1, .5) - at(.5, 0, .5)), np.linalg.norm(at(.5, .5, 1) - at(.5, .5, 0))]
        share = [min(bevel / max(d, 1e-6), 0.45) for d in length]
        points, normals, index = [], [], {}
        for axis in range(3):
            others = [k for k in range(3) if k != axis]
            for side in (0, 1):
                mid = [0.5] * 3
                mid[axis] = side
                a, b = [0.5] * 3, [0.5] * 3
                a[axis] = b[axis] = side
                a[others[0]], b[others[1]] = 1, 1
                n = np.cross(at(*a) - at(*mid), at(*b) - at(*mid))
                n /= np.linalg.norm(n) or 1
                if np.dot(n, at(*mid) - center) < 0:
                    n = -n
                for i in (0, 1):
                    for j in (0, 1):
                        w = [0.0] * 3
                        w[axis] = side
                        w[others[0]] = share[others[0]] if i == 0 else 1 - share[others[0]]
                        w[others[1]] = share[others[1]] if j == 0 else 1 - share[others[1]]
                        c = [0] * 3
                        c[axis], c[others[0]], c[others[1]] = side, i, j
                        index[(tuple(c), axis)] = len(points)
                        points.append(tuple(at(*w)))
                        normals.append(tuple(n))
        faces = []
        for axis in range(3):
            o = [k for k in range(3) if k != axis]
            for side in (0, 1):
                if (axis, side) in skip:
                    continue
                loop = []
                for i, j in ((0, 0), (1, 0), (1, 1), (0, 1)):
                    c = [0] * 3
                    c[axis], c[o[0]], c[o[1]] = side, i, j
                    loop.append(index[(tuple(c), axis)])
                faces.append(tuple(loop))
        if bevel:
            for axis in range(3):
                o = [k for k in range(3) if k != axis]
                for i in (0, 1):
                    for j in (0, 1):
                        ends = []
                        for e in (0, 1):
                            c = [0] * 3
                            c[axis], c[o[0]], c[o[1]] = e, i, j
                            ends.append(tuple(c))
                        faces.append((index[(ends[0], o[0])], index[(ends[1], o[0])], index[(ends[1], o[1])], index[(ends[0], o[1])]))
            for c in np.ndindex(2, 2, 2):
                faces.append(tuple(index[(c, axis)] for axis in range(3)))
        self.add(points, normals, faces, mat, **options)

    def box(self, x0, y0, z0, x1, y1, z1, mat, bevel=0.0, **options):
        self.hexa([(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], mat, bevel, **options)

    def sweep(self, path, profile, mat, closed=False, **options):
        path = [np.array(p, float) for p in path]
        count = len(path)
        edges = []
        for i in range(count if closed else count - 1):
            d = path[(i + 1) % count] - path[i]
            d /= np.linalg.norm(d)
            edges.append(np.array([d[1], -d[0]]))
        miters = []
        for i in range(count):
            a = edges[i - 1] if closed or i else edges[0]
            b = edges[i % len(edges)] if closed or i < count - 1 else edges[-1]
            m = a + b
            miters.append(m / max(np.dot(m, a), 1e-6))
        for run in profile:
            for i, n in enumerate(edges):
                j = (i + 1) % count
                points, normals = [], []
                for k, (out, y) in enumerate(run):
                    before, after = run[max(k - 1, 0)], run[min(k + 1, len(run) - 1)]
                    d_out, d_y = after[0] - before[0], after[1] - before[1]
                    size = math.hypot(d_out, d_y) or 1
                    normal = (n[0] * d_y / size, -d_out / size, n[1] * d_y / size)
                    for p, m in ((path[i], miters[i]), (path[j], miters[j])):
                        q = p + m * out
                        points.append((q[0], y, q[1]))
                        normals.append(normal)
                faces = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(len(run) - 1)]
                self.add(points, normals, faces, mat, **options)

    def tube(self, points, radius, mat, sides=8, **options):
        points = [np.array(p, float) for p in points]
        ring, normals = [], []
        for i, p in enumerate(points):
            d = points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]
            d /= np.linalg.norm(d)
            a = np.cross(d, (0, 1, 0) if abs(d[1]) < 0.9 else (1, 0, 0))
            a /= np.linalg.norm(a)
            b = np.cross(d, a)
            for k in range(sides):
                t = 2 * math.pi * k / sides
                n = a * math.cos(t) + b * math.sin(t)
                ring.append(tuple(p + n * radius))
                normals.append(tuple(n))
        faces = [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k)
                 for i in range(len(points) - 1) for k in range(sides)]
        self.add(ring, normals, faces, mat, **options)

    def build(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.points, [], [f for f, _ in self.faces])
        for mat in self.materials:
            mesh.materials.append(material(mat))
        mesh.polygons.foreach_set('material_index', self.slots)
        mesh.polygons.foreach_set('use_smooth', [True] * len(self.faces))
        layer = mesh.uv_layers.new(name='UVMap')
        layer.data.foreach_set('uv', [c for _, uv in self.faces for pair in uv for c in pair])
        paint = mesh.color_attributes.new('Tint', 'FLOAT_COLOR', 'POINT')
        paint.data.foreach_set('color', [c for t in self.tints for c in t])
        mesh.normals_split_custom_set_from_vertices(self.normals)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj


class Frame:
    def __init__(self, origin, along, out):
        self.origin = np.array(origin, float)
        self.along = np.array(along, float)
        self.out = np.array(out, float)

    def vector(self, v):
        return tuple(self.along * v[0] + np.array((0, 1, 0)) * v[1] + self.out * v[2])

    def point(self, p):
        return tuple(self.origin + np.array(self.vector(p)))


LIMITS = {
    'ceramic_vase': 2200, 'brass_vase': 3000, 'food_': 420, 'lemon': 420, 'wine_bottles': 1700, 'potted_plant_01_pebbles': 5000,
    'potted_plant_01_leaves': 60000, 'potted_plant_02_dirt': 3500, 'wicker_basket': 9000, 'plastic_crate_01': 6000,
    'cardboard_box': 3500, 'street_lamp': 14000, 'jug_01': 2200, 'hand_truck': 7000, 'pachira': 9000,
}


def slim(part, mesh):
    limit = next((v for k, v in LIMITS.items() if part.startswith(k)), None)
    if not limit or len(mesh.polygons) <= limit:
        return mesh
    obj = bpy.data.objects.new('slim', mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.modifiers.new('slim', 'DECIMATE').ratio = limit / len(mesh.polygons)
    small = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj)
    return small


class Library:
    def __init__(self):
        self.originals = {}
        self.solids = []

    def load(self, name):
        if name in self.originals:
            return self.originals[name]
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(SOURCE, 'models', name, f'{name}.gltf'))
        new = [o for o in bpy.data.objects if o not in before]
        parts = []
        for o in new:
            if o.type == 'MESH':
                mesh = o.data.copy()
                mesh.transform(o.matrix_world)
                mesh.name = o.name
                parts.append((o.name.split('.')[0], mesh))
        for o in new:
            bpy.data.objects.remove(o)
        self.originals[name] = [(part, slim(part, mesh)) for part, mesh in parts]
        return self.originals[name]

    def place(self, name, x, y, z, yaw=0.0, scale=1.0, only=None, group='props', center=False, tilt=None):
        placed = []
        chosen = [(n, m) for n, m in self.load(name) if only is None or any(n.endswith(part) for part in only)]
        move = Matrix()
        if center:
            points = np.array([v.co[:] for _, m in chosen for v in m.vertices])
            low, high = points.min(0), points.max(0)
            move = Matrix.Translation((-(low[0] + high[0]) / 2, -(low[1] + high[1]) / 2, -low[2]))
        size = Matrix.Diagonal((*(scale if isinstance(scale, tuple) else (scale,) * 3), 1))
        for part, mesh in chosen:
            obj = bpy.data.objects.new(f'{name}-{part}', mesh.copy())
            obj.matrix_world = Matrix.Translation(to_blender((x, y, z))) @ Matrix.Rotation(yaw, 4, 'Z') @ (tilt or Matrix()) @ size @ move
            obj['group'] = group
            bpy.context.scene.collection.objects.link(obj)
            placed.append(obj)
        return placed

    def solid(self, x0, z0, x1, z1, y0=0.0, y1=1.0):
        self.solids.append([round(v, 3) for v in (x0, y0, z0, x1, y1, z1)])

    def save(self, path):
        with open(path, 'w') as f:
            json.dump(self.solids, f)
