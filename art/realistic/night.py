import math
import os

import bpy
import numpy as np
from mathutils import Matrix, Vector

from kit import GLOW, SOURCE, TILES, Frame, material, to_blender
from scene import (BAYS, BLOCKS, CASTLE, DECK, EAVES, FLOOR, LAMPS, LENGTH, SPACING, SPRING, SIGNS, UPPER,
                   arcade, bulb, city, fine, glow, ground, library, panel, rng, ware)

E, W, S, N = math.pi / 2, -math.pi / 2, 0, math.pi
PINK, CYAN, WARM, WHITE = 'neon_pink', 'neon_cyan', 'glow_warm', 'neon_white'

FINISH = (
    ('tezontle', 'tezontle'), ('ventana · luz', 'landmark_window'), ('vidrio · luz', 'landmark_window'), ('vidrio · ámbar', 'landmark_window'),
    ('vidriera', 'landmark_window'), ('penumbra', 'pane'), ('farol', 'glow_warm'), ('red · cian', CYAN), ('serpiente', PINK),
    ('cantera', 'stone'), ('caliza', 'trim'), ('estuco', 'plaster'), ('bronce', 'iron'), ('reja', 'iron'), ('cedro', 'timber'),
    ('losa', 'paving'), ('mármol', 'paving'), ('azotea', 'paving'),
)


def landmark(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SOURCE, 'landmarks', f'{name}.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    for o in [o for o in new if o.type == 'MESH']:
        source = o.data
        source.transform(o.matrix_world)
        count = len(source.polygons)
        finishes = [next((ours for key, ours in FINISH if key in m.name.lower()), None) for m in source.materials]
        slots = np.empty(count, np.int32)
        source.polygons.foreach_get('material_index', slots)
        points = np.empty(len(source.vertices) * 3, np.float32)
        source.vertices.foreach_get('co', points)
        points = points.reshape(-1, 3)
        corners = np.empty(len(source.loops), np.int32)
        source.loops.foreach_get('vertex_index', corners)
        corners = corners.reshape(-1, 3)
        smooth = np.empty(len(source.loops) * 3, np.float32)
        source.corner_normals.foreach_get('vector', smooth)
        smooth = smooth.reshape(-1, 3, 3)
        keep = np.array([finishes[s] is not None for s in slots])
        names = sorted({finishes[s] for s in slots[keep]})
        index = np.array([names.index(f) if f else 0 for f in finishes])
        used, inverse = np.unique(corners[keep], return_inverse=True)
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(points[used].tolist(), [], inverse.reshape(-1, 3).tolist())
        for n in names:
            mesh.materials.append(material(n))
        chosen = index[slots[keep]]
        mesh.polygons.foreach_set('material_index', chosen.astype(np.int32))
        mesh.polygons.foreach_set('use_smooth', np.ones(len(chosen), bool))
        flat = np.empty(len(chosen) * 3, np.float32)
        mesh.polygons.foreach_get('normal', flat)
        axis = np.abs(flat.reshape(-1, 3)).argmax(-1)
        spots = points[corners[keep]]
        sizes = np.array([TILES[n][1] if n in TILES else 1 for n in names])[chosen][:, None]
        x, y, z = spots[..., 0], spots[..., 2], -spots[..., 1]
        u = np.where(axis[:, None] == 0, z, x) / sizes
        v = np.where(axis[:, None] == 2, -z, y) / sizes
        layer = mesh.uv_layers.new(name='UVMap')
        layer.data.foreach_set('uv', np.stack([u, v], -1).astype(np.float32).ravel())
        paint = mesh.color_attributes.new('Tint', 'FLOAT_COLOR', 'POINT')
        paint.data.foreach_set('color', np.ones(len(mesh.vertices) * 4, np.float32))
        mesh.normals_split_custom_set(smooth[keep].reshape(-1, 3).tolist())
        obj = bpy.data.objects.new(name, mesh)
        obj['group'] = 'landmarks'
        bpy.context.scene.collection.objects.link(obj)
    for o in new:
        bpy.data.objects.remove(o)


def flood(point, target, power, color=(1, 0.66, 0.36), size=0.6, spread=95):
    light = bpy.data.lights.new('flood', 'SPOT')
    light.energy = power
    light.color = color
    light.spot_size = math.radians(spread)
    light.spot_blend = 0.7
    light.shadow_soft_size = size
    obj = bpy.data.objects.new('flood', light)
    a, b = Vector(to_blender(point)), Vector(to_blender(target))
    obj.location = a
    obj.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(obj)


def board(name, center, right, width, kind='sign_box', depth=0.09, both=False):
    cell = SIGNS[name]
    height = width * cell['h'] / cell['w']
    right = np.array(right, float)
    up = np.array((0, 1, 0), float)
    out = np.cross(right, up)
    center = np.array(center, float)
    u0, v0, u1, v1 = panel(name)
    frame = Frame(center, right, out)
    fine.box(-width / 2 - 0.02, -height / 2 - 0.02, -depth, width / 2 + 0.02, height / 2 + 0.02, -0.006, 'iron', 0.008, frame=frame, tint=(1.6, 1.5, 1.4))
    faces = [(frame, 0.0, 1)] + ([(Frame(center, -right, -out), depth + 0.006, 1)] if both else [])
    for face, w, _ in faces:
        glow.quad([(-width / 2, -height / 2, w), (width / 2, -height / 2, w), (width / 2, height / 2, w), (-width / 2, height / 2, w)], (0, 0, 1), kind, frame=face, uvs=[(u0, v0), (u1, v0), (u1, v1), (u0, v1)])


def bill(name, center, right, width, tilt=0.0):
    u0, v0, u1, v1 = panel(name)
    right = np.array(right, float)
    up = np.array((0, 1, 0), float)
    frame = Frame(np.array(center, float), right * math.cos(tilt) + up * math.sin(tilt), np.cross(right, up))
    height = width * SIGNS[name]['h'] / SIGNS[name]['w']
    lean = right * -math.sin(tilt) + up * math.cos(tilt)
    c = np.array(center, float)
    corners = [tuple(c + frame.along * sx * width / 2 + lean * sy * height / 2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    fine.add(corners, [tuple(frame.out)] * 4, [(0, 1, 2, 3)], 'bills', uvs=[(u0, v0), (u1, v0), (u1, v1), (u0, v1)], tint=(1, 1, 1))


def tube_light(a, b, mat, hold=(0, 0, 0)):
    glow.tube([a, b], 0.013, mat, sides=6)
    a, b, hold = np.array(a, float), np.array(b, float), np.array(hold, float)
    for t in (0.04, 0.5, 0.96):
        p = a * (1 - t) + b * t
        fine.tube([tuple(p), tuple(p + hold)], 0.012, 'iron', sides=5, tint=(2, 2, 2))
    fine.tube([tuple(a + hold), tuple(b + hold)], 0.022, 'iron', sides=6, tint=(2, 2, 2))


def shop_signs():
    north, south = BLOCKS
    right = (0, 0, -1)
    for name, z, width, kind in (('sombreros', north + 5.25, 2.5, 'sign_box'), ('joyeria', north + 14.4, 2.7, 'sign_box'), ('libros', north + 18.5, 2.7, 'sign_box'), ('cafe', north + 31.25, 1.7, 'sign_neon'),
                                 ('farmacia', south + 6.4, 2.6, 'sign_box'), ('taqueria', south + 18.5, 1.8, 'sign_neon'), ('joyeria', south + 27.2, 2.5, 'sign_box')):
        board(name, (30.14, 3.24, z), right, width, kind)
    board('abierto', (29.93, 1.75, north + 35.2), right, 0.66, 'sign_neon', 0.02)
    board('abierto', (29.93, 1.75, south + 23.2), right, 0.66, 'sign_neon', 0.02)
    for name, z in (('blade_joyas', north + 11.7), ('blade_libros', north + 21.2), ('blade_cafe', north + 28.8), ('blade_relojes', south + 11.5), ('blade_joyas', south + 21), ('blade_cafe', south + 33)):
        board(name, (30.62, 2.98, z), (1, 0, 0), 0.66, 'sign_box', 0.08, both=True)
        fine.box(30.0, 3.2, z - 0.05, 30.98, 3.225, z - 0.03, 'iron', tint=(1, 1, 1))
    board('hotel', (36.82, 6.7, north + 37.2), (1, 0, 0), 0.78, 'sign_neon', 0.16, both=True)
    for y in (5.7, 7.7):
        fine.box(36.0, y, north + 37.08, 36.45, y + 0.04, north + 37.14, 'iron', tint=(1, 1, 1))
    board('cruz', (36.62, 4.95, south + 2.2), (1, 0, 0), 0.72, 'sign_green', 0.12, both=True)
    fine.box(36.0, 5.2, south + 2.11, 36.3, 5.24, south + 2.17, 'iron', tint=(1, 1, 1))
    board('taqueria', (21.5, 3.62, 84.1), (1, 0, 0), 2.2, 'sign_neon')
    board('farmacia', (14.5, 3.62, 91.9), (-1, 0, 0), 2.6)


def neon():
    for z0, bays in ((BLOCKS[0], {0: CYAN, 3: PINK, 6: CYAN, 8: PINK, 10: CYAN, 11: PINK}), (BLOCKS[1], {0: PINK, 2: CYAN, 5: PINK, 8: CYAN, 10: PINK})):
        for i, color in bays.items():
            z = z0 + 0.5 + SPACING * (i + 0.5)
            tube_light((36.13, 3.76, z - 0.95), (36.13, 3.76, z + 0.95), color, (-0.05, 0.02, 0))
    for k, z in enumerate((49.1, 58.4, 67.6, 73.8, 81.6)):
        tube_light((30.1, 3.44, z - 0.6), (30.1, 3.44, z + 0.6), PINK if k % 2 else CYAN, (-0.06, 0, 0))
    for x, mat in ((9, PINK), (27, CYAN)):
        tube_light((x - 1, 4.02, 84.27), (x + 1, 4.02, 84.27), mat, (0, 0, -0.05))


def lamps():
    for z in (58, 75, 93, 110):
        bulb((53.2, FLOOR + 3.27 * 1.15, z), 0.05, 70)
    for z0, column in ((46, 12), (46, 8), (46, 4), (46, 0), (92, 0), (92, 4), (92, 8)):
        bulb((36.49, 3.29, z0 + SPACING * column + 0.5), 0.04, 26)
    for x, z in ((66, 58), (66, 92), (84, 74), (84, 104), (104, 60), (104, 92), (126, 74), (126, 110)):
        library.place('street_lamp_01', x, FLOOR, z, 0, 1.15, group='lamps')
        library.solid(x - 0.15, z - 0.15, x + 0.15, z + 0.15, 0, 4)
        bulb((x, FLOOR + 3.27 * 1.15, z), 0.05, 90)
    for x, z in ((6, 86.0), (18, 90.4)):
        bulb((x, 5.0, z), 0.1, 30)


def floodlights():
    for x in (68, 78, 89, 100, 110):
        flood((x, 0.4, 47.5), (x + (89 - x) * 0.2, 17, 38), 1500)
    for z in (6, 18, 30):
        flood((57.5, 0.4, z), (66, 13, z), 900, color=(1, 0.58, 0.28))
    for x, z in ((71, 40), (107, 40)):
        flood((x, 15.5, z + 1.6), (x, 32, z - 3), 420, color=(1, 0.74, 0.48), size=0.3)
    flood((89, 14, 20), (89, 30, 8), 400, color=(0.55, 0.75, 1.0))
    for z in range(48, 160, 16):
        flood((143, 0.4, z), (150, 11, z), 700)
    for x in (56, 70, 84):
        flood((x, 0.4, 139.5), (x, 10, 146), 480)
    for x in (108, 124):
        flood((x, 0.4, 139.5), (x, 9, 146), 380)
    for x in (120, 128):
        flood((x, 0.4, 46), (x, 9, 38), 480, color=(1, 0.6, 0.32))


def bulbs_along(points, count, power, sag):
    a, b = (np.array(p, float) for p in points)
    rope = [tuple(a * (1 - t) + b * t - np.array((0, sag * 4 * t * (1 - t), 0))) for t in np.linspace(0, 1, 25)]
    fine.tube(rope, 0.005, 'iron', sides=4, tint=(1, 1, 1))
    for i in range(count):
        t = (i + 0.5) / count
        p = a * (1 - t) + b * t - np.array((0, sag * 4 * t * (1 - t), 0))
        fine.box(p[0] - 0.012, p[1] - 0.045, p[2] - 0.012, p[0] + 0.012, p[1], p[2] + 0.012, 'iron', tint=(1, 1, 1))
        glow.tube([(p[0], p[1] - 0.045, p[2]), (p[0], p[1] - 0.06, p[2]), (p[0], p[1] - 0.085, p[2]), (p[0], p[1] - 0.105, p[2])], 0.026, WARM, sides=8)
        if power:
            bulb((p[0], p[1] - 0.14, p[2]), 0.03, power)


def stalls():
    p = library.place
    bulbs_along(((40.85, 2.24, 80.36), (43.55, 2.24, 80.36)), 5, 5, 0.06)
    bulbs_along(((40.85, 2.3, 79.0), (43.55, 2.3, 79.0)), 3, 7, 0.05)
    p('trashbag', 40.55, 0, 78.95, 0.4, 1.0)
    p('trashbag', 40.5, 0, 78.4, 2.2, 0.85)
    p('plastic_crate_03', 43.9, 0, 78.7, 0.5, 1.1)
    p('plastic_crate_03', 43.92, 0.29, 78.72, 0.62, 1.1)

    x, z = 39.7, 71.2
    p('CoffeeCart_01', x, 0, z, -W, 1.05)
    library.solid(x - 0.7, z - 1.1, x + 0.7, z + 1.2, 0, 1.7)
    board('tamales', (x + 0.42, 0.72, z), (0, 0, -1), 0.86, 'sign_box', 0.04)
    p('small_lpg_tank', x - 0.5, 0, z + 1.35, 0.3)
    p('pot_enamel_01', x + 0.12, 1.12, z - 0.5, 0.4, 1.7)
    p('wooden_stool_01', x + 1.15, 0, z + 0.9, 0.2)
    p('wooden_stool_01', x + 1.3, 0, z - 0.4, 1.3)
    p('plastic_monobloc_chair_01', x + 1.0, 0, z + 1.8, 2.4)
    pole = (x - 0.62, z - 0.2)
    fine.tube([(pole[0], 0, pole[1]), (pole[0], 2.62, pole[1])], 0.021, 'iron', tint=(3, 3, 3))
    top, sides, reach = 2.66, 8, 1.55
    ring = [(pole[0] + reach * math.cos(2 * math.pi * i / sides), 2.18, pole[1] + reach * math.sin(2 * math.pi * i / sides)) for i in range(sides)]
    for i in range(sides):
        a, b = ring[i], ring[(i + 1) % sides]
        tint = (0.62, 0.06, 0.05) if i % 2 else (1.05, 0.95, 0.8)
        n = np.cross(np.array(b) - a, np.array((pole[0], top, pole[1])) - a)
        n = n / np.linalg.norm(n) * (1 if n[1] > 0 else -1)
        middle = [((a[k] + b[k]) / 2 * 0.52 + (pole[0], top, pole[1])[k] * 0.48) - (0.035 if k == 1 else 0) for k in range(3)]
        city.add([a, b, (pole[0], top, pole[1]), tuple(middle)], [tuple(n)] * 4, [(0, 1, 3), (1, 2, 3), (2, 0, 3)], 'canvas', tint=tint)
        low = [(q[0], q[1] - 0.17, q[2]) for q in (b, a)]
        out = ((a[0] + b[0]) / 2 - pole[0], 0, (a[2] + b[2]) / 2 - pole[1])
        size = math.hypot(out[0], out[2])
        city.add([a, b, *low], [(out[0] / size, 0, out[2] / size)] * 4, [(0, 1, 2, 3)], 'canvas', tint=tint)
        fine.tube([(pole[0], top - 0.03, pole[1]), a], 0.006, 'iron', sides=4, tint=(2, 2, 2))
    for dx, dz in ((0.35, -0.45), (0.4, 0.5)):
        fine.tube([(x + dx, 2.25, z + dz), (x + dx, 2.02, z + dz)], 0.004, 'iron', sides=4, tint=(1, 1, 1))
        glow.tube([(x + dx, 2.02, z + dz), (x + dx, 1.97, z + dz), (x + dx, 1.94, z + dz)], 0.03, WARM, sides=8)
        bulb((x + dx, 1.88, z + dz), 0.03, 22)


def street_life():
    p = library.place
    for x, z, yaw in ((51.2, 88.5, E + 0.06), (51.15, 90.4, E - 0.05), (51.3, 92.2, E + 0.1)):
        p('concrete_road_barrier_02', x, 0, z, yaw, 1.1)
        library.solid(x - 0.35, z - 0.9, x + 0.35, z + 0.9, 0, 1.2)
    for x, y, z, yaw in ((36.75, FLOOR, 64.0, 0.4), (36.72, FLOOR, 64.55, 2.0), (30.45, FLOOR, 97.4, 1.0), (37.0, FLOOR, 101.2, 1.4), (37.15, FLOOR, 101.7, 3.0)):
        p('trashbag', x, y, z, yaw, 0.95)
    p('WetFloorSign_01', 32.0, FLOOR, 70.2, 0.5)
    library.solid(31.8, 70, 32.2, 70.4, 0, 0.6)
    p('wooden_broom', 30.18, FLOOR + 0.16, 72.5, E, 1.0)
    p('wooden_stool_01', 30.6, FLOOR, 72.1, 0.4)
    for x, y, z, yaw in ((12.5, 5.6, 84.25, S), (22.5, 5.4, 84.25, S), (27.6, 5.6, 91.75, N), (17.5, 5.5, 91.75, N)):
        p('exterior_aircon_unit', x, y, z, yaw, 0.9, only=('_unit',), center=False)
    for name, center, right, width, tilt in (
        ('bill_baile', (35.5, 1.45, 84.12), (1, 0, 0), 0.5, 0.02), ('bill_lucha', (36.02, 1.4, 80.4), (0, 0, -1), 0.46, -0.03), ('bill_teatro', (36.02, 1.5, 71.15), (0, 0, -1), 0.5, 0.02),
        ('bill_circo', (36.02, 1.35, 61.9), (0, 0, -1), 0.48, 0.04), ('bill_lucha', (35.45, 1.5, 91.88), (-1, 0, 0), 0.5, -0.02), ('bill_baile', (36.02, 1.42, 95.6), (0, 0, -1), 0.5, 0.03),
        ('bill_teatro', (34.98, 1.45, 77.35), (0, 0, 1), 0.46, 0.02), ('bill_circo', (34.98, 1.5, 68.1), (0, 0, 1), 0.46, -0.03), ('bill_renta', (30.02, 1.7, 73.4), (0, 0, -1), 0.42, 0.03),
        ('bill_lucha', (30.02, 1.75, 65.0 - 5.2), (0, 0, -1), 0.48, -0.02), ('bill_baile', (30.02, 1.7, 59.2), (0, 0, -1), 0.48, 0.03), ('bill_circo', (30.02, 1.72, 95.0), (0, 0, -1), 0.48, 0.02),
        ('bill_lucha', (24.3, 1.8, 84.02), (1, 0, 0), 0.5, 0.02), ('bill_teatro', (24.85, 1.84, 84.02), (1, 0, 0), 0.5, -0.03), ('bill_baile', (18.8, 1.8, 84.02), (1, 0, 0), 0.5, 0.01)):
        bill(name, center, right, width, tilt)
    for x, z, out in ((36.07, 84.0 - 0.75, (1, 0)), (36.07, 92.75, (1, 0)), (23.9, 84.07, (0, 1)), (11.6, 84.07, (0, 1)), (24.6, 91.93, (0, -1))):
        q = (x + out[0] * 0.03, z + out[1] * 0.03)
        fine.tube([(q[0], EAVES - 0.1, q[1]), (q[0], UPPER + 0.45, q[1]), (q[0] + out[0] * 0.2, UPPER + 0.2, q[1] + out[1] * 0.2), (q[0] + out[0] * 0.2, 3.75, q[1] + out[1] * 0.2), (q[0] + out[0] * 0.04, 3.5, q[1] + out[1] * 0.04), (q[0] + out[0] * 0.04, 0.3, q[1] + out[1] * 0.04), (q[0] + out[0] * 0.14, 0.2, q[1] + out[1] * 0.14)], 0.045, 'iron', sides=10, tint=(3.2, 3.6, 3.1))
    for k in range(4):
        wave = lambda t, k=k: 4.42 + 0.03 * k - 0.05 * abs(math.sin(t * math.pi * 7 + k * 0.4))
        fine.tube([(36.24 + 0.012 * k, wave(t), 46.5 + 37 * t) for t in np.linspace(0, 1, 90)], 0.007 + 0.003 * (k % 2), 'iron', sides=5, tint=(1, 1, 1))
        fine.tube([(1 + 34.5 * t, wave(t) - 0.5, 84.06 + 0.012 * k) for t in np.linspace(0, 1, 90)], 0.006 + 0.003 * (k % 2), 'iron', sides=5, tint=(1, 1, 1))
        fine.tube([(35.8 - 2 * k + 0.4 * t, 7.9 - 0.2 * k - (0.9 + 0.2 * k) * 4 * t * (1 - t), 84 + 8 * t) for t in np.linspace(0, 1, 26)], 0.008, 'iron', sides=5, tint=(1, 1, 1))
    for i in range(520):
        if i % 3 == 0:
            x, z = rng.uniform(37.9, 38.5), rng.uniform(47, 84)
        elif i % 3 == 1:
            x, z = rng.uniform(50.5, 52), rng.uniform(56, 108)
        else:
            x, z = rng.uniform(36.2, 50), rng.uniform(60, 98)
        y = (FLOOR if x < 37.8 and not 85 < z < 91 else 0) + 0.012
        size, turn = rng.uniform(0.018, 0.05), rng.uniform(0, 6.28)
        tone = rng.choice([(0.35, 0.2, 0.08), (0.25, 0.13, 0.06), (0.5, 0.34, 0.1), (0.5, 0.45, 0.4)])
        points = [(x + size * a * math.cos(turn) - size * b * math.sin(turn), y + 0.006 * abs(a), z + size * a * math.sin(turn) + size * b * math.cos(turn)) for a, b in ((-1.3, 0), (-0.4, 0.5), (0.5, 0.45), (1.3, 0), (0.5, -0.45), (-0.4, -0.5))]
        fine.add(points, [(0, 1, 0)] * 6, [(0, 1, 2, 3, 4, 5)], 'cream', tint=tone)


def dress():
    for name in ('catedral', 'sagrario', 'palacio-nacional', 'ayuntamiento', 'edificio-gemelo'):
        landmark(name)
    shop_signs()
    neon()
    lamps()
    floodlights()
    stalls()
    street_life()
