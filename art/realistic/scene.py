import json
import math
import os
import random

import bpy
import numpy as np
from mathutils import Matrix, Vector

from kit import HERE, SOURCE, Builder, Frame, Library, material, to_blender

with open(os.path.join(HERE, 'signs.json')) as f:
    SIGNS = json.load(f)
FLOOR = 0.15
DECK = 3.85
UPPER = 4.3
EAVES = 9.1
BLOCKS = (46, 92)
LENGTH = 38
BAYS = 12
SPACING = (LENGTH - 1) / BAYS
SPRING = 2.38

arcade, city, ground, fine, far, glow, blockers = (Builder(n) for n in ('arcade', 'city', 'ground', 'fine', 'far', 'glow', 'blockers'))
library = Library()
rng = random.Random(7)

CAP = [[(0.0, 2.02), (0.03, 2.02)], [(0.03, 2.02), (0.045, 2.035), (0.05, 2.05), (0.045, 2.065), (0.03, 2.08)], [(0.03, 2.08), (0.015, 2.09), (0.015, 2.14)],
       [(0.015, 2.14), (0.03, 2.17), (0.06, 2.2), (0.1, 2.22)], [(0.1, 2.22), (0.1, 2.27)], [(0.1, 2.27), (0.125, 2.275), (0.13, 2.285)], [(0.13, 2.285), (0.13, 2.365)], [(0.13, 2.365), (0.12, 2.38), (0.0, 2.38)]]
BASE = [[(0.12, 0.0), (0.12, 0.4)], [(0.12, 0.4), (0.105, 0.42)], [(0.105, 0.42), (0.085, 0.42)], [(0.085, 0.42), (0.1, 0.435), (0.105, 0.455), (0.1, 0.475), (0.085, 0.49)], [(0.085, 0.49), (0.05, 0.5), (0.02, 0.53), (0.005, 0.56)], [(0.005, 0.56), (0.005, 0.6), (-0.03, 0.6)]]
BELT = [[(0, 3.85), (0.05, 3.85)], [(0.05, 3.85), (0.05, 3.93)], [(0.05, 3.93), (0.07, 3.95), (0.12, 3.98), (0.15, 4.03)], [(0.15, 4.03), (0.19, 4.03)], [(0.19, 4.03), (0.19, 4.15)], [(0.19, 4.15), (0.21, 4.16), (0.215, 4.18), (0.21, 4.2)], [(0.21, 4.2), (0.0, 4.3)]]
CORNICE = [[(0, 0), (0.06, 0)], [(0.06, 0), (0.06, 0.14)], [(0.06, 0.14), (0.08, 0.17), (0.14, 0.2), (0.2, 0.26)], [(0.2, 0.26), (0.24, 0.26)], [(0.24, 0.26), (0.24, 0.31)], [(0.24, 0.31), (0.44, 0.33)], [(0.44, 0.33), (0.44, 0.47)], [(0.44, 0.47), (0.47, 0.5), (0.52, 0.56), (0.54, 0.62)], [(0.54, 0.62), (0.54, 0.67)], [(0.54, 0.67), (0.0, 0.75)]]
DADO = [[(0.05, FLOOR), (0.05, 0.98)], [(0.05, 0.98), (0.075, 1.0), (0.08, 1.025), (0.07, 1.05)], [(0.07, 1.05), (0.0, 1.08)]]


def shifted(profile, dy=0.0, out=0.0):
    return [[(o + out, y + dy) for o, y in run] for run in profile]


def rect(x0, z0, x1, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


def column(x0, z0, x1, z1):
    core = 0.045
    arcade.box(x0 + core, 0, z0 + core, x1 - core, SPRING, z1 - core, 'stone', tint=(0.45, 0.42, 0.4), skip=((1, 0), (1, 1)))
    arcade.sweep(rect(x0 + 0.03, z0 + 0.03, x1 - 0.03, z1 - 0.03), BASE, 'trim', closed=True, vary=0.05)
    courses = 4
    height = (2.02 - 0.6) / courses
    for i in range(courses):
        y0, y1 = 0.6 + height * i + 0.004, 0.6 + height * (i + 1) - 0.004
        split = 0.5 + rng.uniform(-0.16, 0.16)
        j = [rng.uniform(-0.004, 0.004) for _ in range(4)]
        if i % 2:
            m = x0 + (x1 - x0) * split
            arcade.box(x0 + 0.03 + j[0], y0, z0 + 0.03 + j[1], m - 0.003, y1, z1 - 0.03 + j[1], 'stone', 0.014, skip=((0, 1), (1, 0), (1, 1)), vary=0.09)
            arcade.box(m + 0.003, y0, z0 + 0.03 + j[2], x1 - 0.03 + j[3], y1, z1 - 0.03 + j[2], 'stone', 0.014, skip=((0, 0), (1, 0), (1, 1)), vary=0.09)
        else:
            m = z0 + (z1 - z0) * split
            arcade.box(x0 + 0.03 + j[0], y0, z0 + 0.03 + j[1], x1 - 0.03 + j[0], y1, m - 0.003, 'stone', 0.014, skip=((2, 1), (1, 0), (1, 1)), vary=0.09)
            arcade.box(x0 + 0.03 + j[2], y0, m + 0.003, x1 - 0.03 + j[2], y1, z1 - 0.03 + j[3], 'stone', 0.014, skip=((2, 0), (1, 0), (1, 1)), vary=0.09)
    arcade.sweep(rect(x0 + 0.03, z0 + 0.03, x1 - 0.03, z1 - 0.03), CAP, 'trim', closed=True, vary=0.05)
    library.solid(x0 - 0.08, z0 - 0.08, x1 + 0.08, z1 + 0.08, 0, SPRING)


def arch(frame, u0, u1, rise, depth, count, left=0.0, right=0.0):
    middle, half = (u0 + u1) / 2, (u1 - u0) / 2
    ring = 0.33
    fan = [math.pi * i / count for i in range(count + 1)]

    def spot(t, extra):
        return middle - math.cos(t) * (half + extra), SPRING + math.sin(t) * (rise + extra)

    def outer(t, extra):
        u, v = spot(t, extra)
        return min(max(u, u0 - left), u1 + right), min(v, DECK - 0.02)

    for i in range(count):
        gap = 0.0035 / half
        a, b = fan[i] + gap, fan[i + 1] - gap
        key = i == count // 2
        proud = 0.075 if key else 0.045 + rng.uniform(-0.004, 0.004)
        extra = ring + (0.05 if key else 0)
        inner = [spot(a, 0), spot(b, 0)]
        rim = [outer(a, extra), outer(b, extra)]
        corners = [(p[0], p[1], w) for p in (inner[0], rim[0], inner[1], rim[1]) for w in (-depth - proud, proud)]
        arcade.hexa(corners, 'stone', 0.012, skip=((0, 0), (0, 1), (1, 1)), frame=frame, vary=0.09)
    steps = 24
    for i in range(steps * 2):
        t = [math.pi * k / (steps * 2) for k in (i, i + 1)]
        (a, b), m = [spot(k, 0.022) for k in t], sum(t) / 2
        arcade.quad([(a[0], a[1], 0.01), (b[0], b[1], 0.01), (b[0], b[1], -depth - 0.01), (a[0], a[1], -depth - 0.01)], (math.cos(m), -math.sin(m), 0), 'stone', frame=frame, tint=(0.4, 0.37, 0.34))
    for w, n in ((0, 1), (-depth, -1)):
        for i in range(steps):
            a, b = (outer(math.pi * k / steps, 0.03) for k in (i, i + 1))
            if b[0] - a[0] < 1e-5:
                continue
            arcade.quad([(a[0], a[1], w), (b[0], b[1], w), (b[0], DECK, w), (a[0], DECK, w)], (0, 0, n), 'stone', frame=frame, tint=(0.97, 0.94, 0.9))
        for e0, e1 in ((u0 - left, u0 + 0.0), (u1, u1 + right)):
            if e1 - e0 > 1e-4:
                arcade.quad([(e0, SPRING, w), (e1, SPRING, w), (e1, DECK, w), (e0, DECK, w)], (0, 0, n), 'stone', frame=frame, tint=(0.97, 0.94, 0.9))


def wall(b, frame, u0, u1, v0, v1, holes, mat, deep=0.28, w=0.0):
    us = sorted({u0, u1, *(h[0] for h in holes), *(h[2] for h in holes)})
    vs = sorted({v0, v1, *(h[1] for h in holes if v0 < h[1] < v1), *(h[3] for h in holes if v0 < h[3] < v1)})
    for a, c in zip(us, us[1:]):
        for d, e in zip(vs, vs[1:]):
            x, y = (a + c) / 2, (d + e) / 2
            if any(h[0] < x < h[2] and h[1] < y < h[3] for h in holes):
                continue
            b.quad([(a, d, w), (c, d, w), (c, e, w), (a, e, w)], (0, 0, 1), mat, frame=frame)
    for a, d, c, e in holes:
        lo, hi = max(d, v0), min(e, v1)
        if lo >= hi:
            continue
        b.quad([(a, lo, w), (a, hi, w), (a, hi, w - deep), (a, lo, w - deep)], (1, 0, 0), 'trim', frame=frame)
        b.quad([(c, lo, w), (c, hi, w), (c, hi, w - deep), (c, lo, w - deep)], (-1, 0, 0), 'trim', frame=frame)
        if v0 < e < v1:
            b.quad([(a, e, w), (c, e, w), (c, e, w - deep), (a, e, w - deep)], (0, -1, 0), 'trim', frame=frame)
        if v0 < d < v1:
            b.quad([(a, d, w), (c, d, w), (c, d, w - deep), (a, d, w - deep)], (0, 1, 0), 'trim', frame=frame)


def surround(b, frame, u0, v0, u1, v1, sill=True, wide=0.2):
    options = {'frame': frame, 'vary': 0.06}
    rows = max(2, round((v1 - v0) / 0.5))
    for side in (0, 1):
        for i in range(rows):
            grow = 0.06 if i % 2 else 0
            a, c = (u0 - wide - grow, u0 + 0.01) if side == 0 else (u1 - 0.01, u1 + wide + grow)
            b.box(a, v0 + (v1 - v0) * i / rows + 0.003, -0.02, c, v0 + (v1 - v0) * (i + 1) / rows - 0.003, 0.06, 'trim', 0.01, skip=((2, 0),), **options)
    parts = max(3, round((u1 - u0 + 2 * wide) / 0.45) // 2 * 2 + 1)
    for i in range(parts):
        a, c = (u0 - wide - 0.06 + (u1 - u0 + 2 * wide + 0.12) * k / parts for k in (i, i + 1))
        b.box(a + 0.002, v1 - 0.01, -0.02, c - 0.002, v1 + 0.27, 0.095 if i == parts // 2 else 0.07, 'trim', 0.01, skip=((2, 0),), **options)
    if sill:
        b.box(u0 - wide - 0.1, v0 - 0.13, -0.02, u1 + wide + 0.1, v0, 0.13, 'trim', 0.015, skip=((2, 0),), **options)


def casement(b, frame, u0, v0, u1, v1, w, panes, rows, glass, wood='timber', tint=(0.55, 0.42, 0.33)):
    options = {'frame': frame, 'tint': tint, 'turn': True}
    t = 0.07
    for a, d, c, e in ((u0, v0, u0 + t, v1), (u1 - t, v0, u1, v1), (u0 + t, v0, u1 - t, v0 + t), (u0 + t, v1 - t, u1 - t, v1)):
        b.box(a, d, w - 0.05, c, e, w + 0.04, wood, 0.006, **options)
    for i in range(1, panes):
        x = u0 + (u1 - u0) * i / panes
        b.box(x - 0.028, v0 + t, w - 0.03, x + 0.028, v1 - t, w + 0.03, wood, 0.005, **options)
    for i in range(1, rows):
        y = v0 + (v1 - v0) * i / rows
        b.box(u0 + t, y - 0.018, w - 0.02, u1 - t, y + 0.018, w + 0.022, wood, 0.004, **options)
    b.quad([(u0 + t, v0 + t, w), (u1 - t, v0 + t, w), (u1 - t, v1 - t, w), (u0 + t, v1 - t, w)], (0, 0, 1), glass, frame=frame)


def balcony(b, frame, u0, u1, y):
    b.box(u0, y - 0.14, 0, u1, y, 0.62, 'trim', 0.02, skip=((2, 0),), frame=frame, vary=0.05)
    for u in (u0 + 0.25, u1 - 0.4):
        b.hexa([(p, q, w) for p in (u, u + 0.15) for q, w in ((y - 0.5, 0), (y - 0.44, 0.16), (y - 0.14, 0), (y - 0.14, 0.5))], 'trim', 0.012, frame=frame)
    top, front, inset = y + 0.98, 0.56, 0.05
    options = {'frame': frame, 'tint': (1, 1, 1)}
    posts = max(6, round((u1 - u0) / 0.115))
    for i in range(posts + 1):
        u = u0 + inset + (u1 - u0 - 2 * inset) * i / posts
        fine.box(u - 0.007, y, front - 0.007, u + 0.007, top, front + 0.007, 'iron', **options)
    for i in range(1, 5):
        for u in (u0 + inset, u1 - inset):
            fine.box(u - 0.007, y, front * i / 5 - 0.007, u + 0.007, top, front * i / 5 + 0.007, 'iron', **options)
    for h, s in ((top, 0.02), (top - 0.14, 0.009), (y + 0.07, 0.012)):
        fine.box(u0 + inset - s, h - s / 2, front - s, u1 - inset + s, h + s / 2, front + s, 'iron', **options)
        for u in (u0 + inset, u1 - inset):
            fine.box(u - s, h - s / 2, 0, u + s, h + s / 2, front, 'iron', **options)


def panel(name):
    cell = SIGNS[name]
    u0, u1 = cell['x'] / 2048, (cell['x'] + cell['w']) / 2048
    v0, v1 = 1 - (cell['y'] + cell['h']) / 2048, 1 - cell['y'] / 2048
    return u0, v0, u1, v1


def curtain_window(frame, a, d, c, e, look):
    u0, v0, u1, v1 = panel(f'curtain_{look}')
    if frame.along[0] * frame.out[2] - frame.along[2] * frame.out[0] < 0:
        u0, u1 = u1, u0
    glow.quad([(a, d, -0.27), (c, d, -0.27), (c, e, -0.27), (a, e, -0.27)], (0, 0, 1), 'window_cold' if look == 'c' else 'window_warm', frame=frame, uvs=[(u0, v0), (u1, v0), (u1, v1), (u0, v1)])


def upper(frame, length, centers, mat, balconies=True, quoins=True):
    v0, v1 = UPPER + 0.12, UPPER + 2.95
    holes = [(c - 0.6, v0, c + 0.6, v1) for c in centers]
    wall(city, frame, 0, length, UPPER - 0.05, EAVES, holes, mat)
    for a, d, c, e in holes:
        surround(city, frame, a, d, c, e, sill=False)
        look = rng.choice((None, None, 'a', 'b', 'a', 'c'))
        casement(city, frame, a, d, c, e, -0.2, 2, 4, 'glass' if look else 'pane')
        if look:
            curtain_window(frame, a, d, c, e, look)
        else:
            city.quad([(a, d, -0.27), (c, d, -0.27), (c, e, -0.27), (a, e, -0.27)], (0, 0, 1), 'dark', frame=frame)
        city.box(a - 0.34, e + 0.3, 0, c + 0.34, e + 0.42, 0.2, 'trim', 0.02, skip=((2, 0),), frame=frame)
        if balconies:
            balcony(city, frame, a - 0.38, c + 0.38, v0)
    if quoins:
        n = 11
        for u, s in ((0, 1), (length, -1)):
            for i in range(n):
                reach = 0.62 if i % 2 else 0.4
                a, c = sorted((u - s * 0.05, u + s * reach))
                y0, y1 = (UPPER + (EAVES - UPPER) * k / n for k in (i, i + 1))
                city.box(a, y0 + 0.004, -0.02, c, y1 - 0.004, 0.05, 'stone', 0.014, skip=((2, 0),), frame=frame, vary=0.08)


def curtain(b, frame, u0, v0, u1, v1, w, color, louver=0.085):
    ends = sorted((frame.point((u, 0, w)) for u in (u0, u1)), key=lambda p: -p[2] * frame.out[0] * -1 if abs(frame.out[0]) else -p[0] * frame.out[2])
    path = [(p[0], p[2]) for p in ends]
    count = max(1, round((v1 - v0 - 0.08) / louver))
    run = []
    for i in range(count * 6 + 1):
        t = i / 6
        run.append((0.013 * math.sin(2 * math.pi * t) + 0.004 * math.sin(4 * math.pi * t), v0 + 0.08 + (v1 - v0 - 0.08) * i / (count * 6)))
    b.sweep(path, [run], 'shutter', tint=color)
    b.box(u0, v0, w - 0.02, u1, v0 + 0.09, w + 0.03, 'shutter', 0.008, frame=frame, tint=color)
    b.box(u0, v1 - 0.32, w - 0.05, u1, v1, w + 0.12, 'shutter', 0.012, frame=frame, tint=color)


COLORS = [(1, 1, 1), (1.7, 1.45, 1.1), (0.55, 0.75, 1.1), (1.5, 0.6, 0.45), (1.3, 1.3, 1.3)]
CASTLE = []


def lower(b, frame, length, openings, mat, y1=DECK, start=0.0):
    holes = []
    for kind, u, wide in openings:
        low, high = (FLOOR, 2.75) if kind in ('shutter', 'open', 'cafe') else (FLOOR, 3.0) if kind == 'castle' else (0.92, 2.75)
        holes.append((u, low, u + wide, high))
    wall(b, frame, start, length, FLOOR, y1, holes, mat, 0.42)
    cuts = sorted((h[0] - 0.2, h[2] + 0.2) for h, o in zip(holes, openings) if o[0] not in ('window', 'vitrine'))
    at = start
    for a, c in cuts + [(length, length)]:
        if a - at > 0.05:
            line = [frame.point((u, 0, 0)) for u in (at, a)]
            line = [(p[0], p[2]) for p in line]
            d = (line[1][0] - line[0][0], line[1][1] - line[0][1])
            if d[1] * frame.out[0] - d[0] * frame.out[2] < 0:
                line.reverse()
            b.sweep(line, DADO, 'stone', tint=(0.66, 0.63, 0.62))
        at = c
    for (kind, u, wide), (a, d, c, e) in zip(openings, holes):
        if d == FLOOR:
            b.box(a, 0.02, -0.43, c, FLOOR + 0.008, 0.02, 'stone', 0.006, frame=frame, tint=(0.62, 0.59, 0.57))
        surround(b, frame, a, d, c, e, sill=kind in ('window', 'vitrine'))
        if kind == 'shutter':
            curtain(b, frame, a, d, c, e, -0.3, rng.choice(COLORS))
        elif kind == 'castle':
            CASTLE.append((frame, (a + c) / 2, wide))
            b.quad([(a, d, -0.4), (c, d, -0.4), (c, e, -0.4), (a, e, -0.4)], (0, 0, 1), 'dark', frame=frame)
        elif kind == 'window':
            casement(b, frame, a, d, c, e, -0.25, 3, 2, 'pane')
            b.quad([(a, d, -0.33), (c, d, -0.33), (c, e, -0.33), (a, e, -0.33)], (0, 0, 1), 'dark', frame=frame)
            grille(frame, a, d, c, e)
        elif kind == 'vitrine':
            casement(b, frame, a, d, c, e, -0.12, 2, 1, 'glass', tint=(0.32, 0.42, 0.36))
            showcase(b, frame, a, d, c, e)


def grille(frame, u0, v0, u1, v1):
    count = round((u1 - u0) / 0.13)
    for i in range(1, count):
        u = u0 + (u1 - u0) * i / count
        fine.box(u - 0.008, v0, -0.068, u + 0.008, v1, -0.052, 'iron', frame=frame, tint=(1, 1, 1))
    for i in (1, 2, 3):
        y = v0 + (v1 - v0) * i / 4
        fine.box(u0, y - 0.012, -0.066, u1, y + 0.012, -0.054, 'iron', frame=frame, tint=(1, 1, 1))


WARES = [('ceramic_vase_01', 1.0), ('ceramic_vase_02', 1.0), ('ceramic_vase_04', 1.0), ('brass_pot_01', 0.9), ('jug_01', 1.1), ('brass_vase_01', 0.7), ('potted_plant_04', 1.2), ('wicker_basket_02', 1.0)]


def ware(point, limit):
    name, scale = rng.choice(WARES)
    parts = library.place(name, *point, rng.uniform(0, 6), scale * rng.uniform(0.85, 1.05), only=('_base',) if name == 'wicker_basket_02' else None)
    height = max((o.matrix_world @ v.co).z for o in parts for v in o.data.vertices) - point[1]
    if height > limit:
        for o in parts:
            spot = o.matrix_world.translation.copy()
            o.matrix_world = Matrix.Translation(spot) @ Matrix.Scale(limit / height, 4) @ Matrix.Translation(-spot) @ o.matrix_world
    if name.startswith('ceramic'):
        color = rng.choice([(0.05, 0.16, 0.5), (0.75, 0.3, 0.06), (0.9, 0.86, 0.75), (0.03, 0.3, 0.26), (0.55, 0.06, 0.05), (0.85, 0.6, 0.12)])
        for o in parts:
            o['color'] = color


def showcase(b, frame, u0, v0, u1, v1):
    back, options = -0.95, {'frame': frame}
    b.quad([(u0, v0, back), (u1, v0, back), (u1, v1, back), (u0, v1, back)], (0, 0, 1), 'cream', **options)
    b.quad([(u0, v0, -0.4), (u0, v1, -0.4), (u0, v1, back), (u0, v0, back)], (1, 0, 0), 'cream', **options)
    b.quad([(u1, v0, -0.4), (u1, v1, -0.4), (u1, v1, back), (u1, v0, back)], (-1, 0, 0), 'cream', **options)
    b.quad([(u0, v1, -0.4), (u1, v1, -0.4), (u1, v1, back), (u0, v1, back)], (0, -1, 0), 'cream', **options)
    b.quad([(u0, v0, -0.1), (u1, v0, -0.1), (u1, v0, back), (u0, v0, back)], (0, 1, 0), 'planks', **options)
    levels = [v0 + 0.62, v0 + 1.2]
    for y in levels:
        b.box(u0, y - 0.035, back, u1, y, -0.5, 'planks', 0.004, frame=frame, turn=True)
    for y in [v0, *levels]:
        count = int((u1 - u0) / 0.42)
        for i in range(count):
            if rng.random() < 0.12:
                continue
            u = u0 + (u1 - u0) * (i + 0.5 + rng.uniform(-0.12, 0.12)) / count
            ware(frame.point((u, y + 0.001, -0.7 if y > v0 else -0.52)), 0.5)
    bulb(frame.point(((u0 + u1) / 2, v1 - 0.06, -0.5)), 0.035, 14)


LAMPS = []


def bulb(point, size, power):
    light = bpy.data.lights.new('bulb', 'POINT')
    light.energy = power
    light.color = (1, 0.66, 0.36)
    light.shadow_soft_size = size
    obj = bpy.data.objects.new('bulb', light)
    obj.location = to_blender(point)
    bpy.context.scene.collection.objects.link(obj)
    LAMPS.append([round(v, 3) for v in point])


def room(x0, z0, x1, z1, mat, holes):
    top = 3.6
    blockers.box(x0, -0.3, z0 - 0.3, x1 + 0.4, FLOOR - 0.03, z1 + 0.3, 'dark')
    at = z0
    for a, c, low, high in [*holes, (z1, z1, FLOOR, top)]:
        for za, zc, ya, yc in ((at, a, FLOOR, top), (a, c, FLOOR, low), (a, c, high, top)):
            if zc - za > 0.01 and yc - ya > 0.01:
                arcade.quad([(x1, ya, za), (x1, ya, zc), (x1, yc, zc), (x1, yc, za)], (-1, 0, 0), mat)
        at = c
    for corners, n, m in (
        ([(x0, FLOOR, z0), (x0, FLOOR, z1), (x0, top, z1), (x0, top, z0)], (1, 0, 0), mat),
        ([(x0, FLOOR, z0), (x1, FLOOR, z0), (x1, top, z0), (x0, top, z0)], (0, 0, 1), mat),
        ([(x0, FLOOR, z1), (x1, FLOOR, z1), (x1, top, z1), (x0, top, z1)], (0, 0, -1), mat),
        ([(x0, top, z0), (x1, top, z0), (x1, top, z1), (x0, top, z1)], (0, -1, 0), 'planks'),
        ([(x0, FLOOR, z0), (x1, FLOOR, z0), (x1, FLOOR, z1), (x0, FLOOR, z1)], (0, 1, 0), 'floor'),
    ):
        arcade.quad(corners, n, m)
    z = z0 + 0.5
    while z < z1:
        arcade.box(x0, top - 0.2, z, x1, top, z + 0.14, 'timber', 0.01, tint=(0.6, 0.5, 0.42))
        z += 0.9


def block(z0):
    z1 = z0 + LENGTH
    north = z0 == BLOCKS[0]
    east = Frame((36, 0, z1), (0, 0, -1), (1, 0, 0))
    for i in range(BAYS + 1):
        z = z0 + SPACING * i
        column(35, z, 36, z + 1)
        if i < BAYS:
            u = z1 - (z + SPACING)
            arch(east, u, u + SPACING - 1, 1.04, 1.0, 11, 0.5, 0.5)
    for origin, along, out in (((30, 0, z1 - 0.2), (1, 0, 0), (0, 0, 1)), ((36, 0, z0 + 0.2), (-1, 0, 0), (0, 0, -1))):
        frame = Frame(origin, along, out)
        south = out[2] > 0
        a, c = (0.35, 5.0) if south else (1.0, 5.65)
        arch(frame, a, c, 1.04, 0.6, 21, 0.35 if south else 1, 1 if south else 0.35)
        side = z1 - 0.8 if south else z0 + 0.2
        arcade.box(30, 0, side, 30.35, SPRING, side + 0.6, 'stone', 0.015, vary=0.05)
        arcade.sweep([(30, side), (30.35, side), (30.35, side + 0.6), (30, side + 0.6)], CAP, 'trim')
        library.solid(30, side, 30.4, side + 0.6, 0, SPRING)

    if north:
        openings = [('shutter', 4, 2.5), ('vitrine', 9, 2.4), ('vitrine', 13, 2.4), ('open', 17, 3), ('vitrine', 22, 2.4), ('castle', 26.2, 1.95), ('cafe', 30, 2.5), ('vitrine', 34, 2.4)]
    else:
        openings = [('vitrine', 1.6, 2.4), ('shutter', 5.2, 2.5), ('shutter', 9.4, 2.4), ('castle', 13.6, 1.95), ('shutter', 17, 3), ('vitrine', 22, 2.4), ('shutter', 26, 2.5), ('shutter', 30, 2.5), ('vitrine', 34, 2.4)]
    inner = Frame((30, 0, z0), (0, 0, 1), (1, 0, 0))
    lower(arcade, inner, LENGTH, openings, 'plaster' if north else 'ochre')
    if north:
        face = Frame((0, 0, z1), (1, 0, 0), (0, 0, 1))
        lower(city, face, 30, [('window', 1.5, 1.6), ('shutter', 5, 3), ('window', 10, 1.6), ('castle', 13.5, 1.95), ('window', 17.4, 1.6), ('shutter', 20, 3), ('vitrine', 25.4, 2.4)], 'plaster')
        room(24, z0 + 15.8, 29.6, z0 + 21.8, 'cream', [(z0 + 17, z0 + 20, FLOOR, 2.75)])
        room(24, z0 + 29.2, 29.6, z0 + 36.9, 'cream', [(z0 + 30, z0 + 32.5, FLOOR, 2.75), (z0 + 34, z0 + 36.4, 0.92, 2.75)])
        for box in ((29.0, 0.88, 33.96, 29.04, 2.79, 36.44), (29.04, 2.75, 33.96, 29.6, 2.79, 36.44), (29.04, 0.88, 33.96, 29.6, 0.92, 36.44), (29.04, 0.92, 33.96, 29.6, 2.75, 34), (29.04, 0.92, 36.4, 29.6, 2.75, 36.44)):
            arcade.box(*box[:2], z0 + box[2], *box[3:5], z0 + box[5], 'planks', 0.004)
        blockers.box(0.5, 0, z0 + 0.5, 23.9, DECK, z1 - 1.1, 'dark')
        blockers.box(24, 0, z0 + 0.5, 28.9, DECK, z0 + 15.7, 'dark')
        blockers.box(24, 0, z0 + 21.9, 28.9, DECK, z0 + 29.1, 'dark')
    else:
        face = Frame((36, 0, z0), (-1, 0, 0), (0, 0, -1))
        lower(city, face, 36, [('vitrine', 7.6, 2.4), ('shutter', 13, 3), ('window', 17.4, 1.6), ('castle', 20.4, 1.95), ('window', 24, 1.6), ('shutter', 28, 3), ('window', 32.6, 1.6)], 'ochre', start=6)
        blockers.box(0.5, 0, z0 + 1.1, 28.9, DECK, z1 - 0.5, 'dark')
    blockers.box(0.4, DECK + 0.02, z0 + 0.4, 35.6, EAVES, z1 - 0.4, 'dark')

    arcade.quad([(30, DECK, z0), (35.2, DECK, z0), (35.2, DECK, z1), (30, DECK, z1)], (0, -1, 0), 'cream', tint=(0.92, 0.88, 0.8))
    beams = 25
    for i in range(beams):
        z = z0 + 0.9 + (LENGTH - 1.8) * i / (beams - 1)
        j = rng.uniform(-0.008, 0.008)
        deep = 0.3 if i % 2 == 0 else 0.2
        half = 0.12 if i % 2 == 0 else 0.075
        arcade.box(29.98, DECK - deep + j, z - half, 35.05, DECK + 0.02, z + half, 'timber', 0.014, vary=0.14, skip=((1, 1), (0, 0), (0, 1)))
    arcade.box(30, DECK - 0.36, z0 + 0.8, 30.14, DECK - 0.22, z1 - 0.8, 'timber', 0.014, turn=False, tint=(0.85, 0.8, 0.75))

    city.sweep(rect(0, z0, 36, z1), BELT, 'trim', closed=True)
    city.sweep(rect(0, z0, 36, z1), shifted(CORNICE, EAVES), 'trim', closed=True)
    city.sweep(rect(0, z0, 36, z1), [[(0.02, EAVES + 0.7), (0.02, EAVES + 1.35)], [(0.02, EAVES + 1.35), (0.09, EAVES + 1.38)], [(0.09, EAVES + 1.38), (0.09, EAVES + 1.5)], [(0.09, EAVES + 1.5), (-0.3, EAVES + 1.52)]], 'trim', closed=True)
    centers = [LENGTH - 0.5 - SPACING * (i + 0.5) for i in range(0, BAYS, 1) if i % 2 == 0]
    upper(east, LENGTH, sorted(centers), 'tezontle')
    front = Frame((0, 0, z1), (1, 0, 0), (0, 0, 1))
    back = Frame((36, 0, z0), (-1, 0, 0), (0, 0, -1))
    for frame in (front, back):
        upper(frame, 36, [3 + 5 * i for i in range(7)], 'tezontle')
    city.quad([(0, EAVES + 0.6, z0), (36, EAVES + 0.6, z0), (36, EAVES + 0.6, z1), (0, EAVES + 0.6, z1)], (0, 1, 0), 'paving')

    ground.quad([(30, FLOOR, z0), (36, FLOOR, z0), (36, FLOOR, z1), (30, FLOOR, z1)], (0, 1, 0), 'floor')


def neighbour(frame, length, mat, first=1.6):
    options = []
    u = first
    while u + 3.4 < length:
        options.append((rng.choice(['shutter', 'castle', 'window', 'shutter']), u))
        u += 4.6
    lower(city, frame, length, [(k, u, {'shutter': 2.6, 'castle': 1.95, 'window': 1.6}[k]) for k, u in options], mat)
    upper(frame, length, [u + 1.3 for _, u in options], mat)
    ends = [frame.point((u, 0, 0)) for u in (0, length)]
    line = [(p[0], p[2]) for p in ends]
    d = (line[1][0] - line[0][0], line[1][1] - line[0][1])
    if d[1] * frame.out[0] - d[0] * frame.out[2] < 0:
        line.reverse()
    city.sweep(line, BELT, 'trim')
    city.sweep(line, shifted(CORNICE, EAVES), 'trim')
    inner = [frame.point(p) for p in ((0, 0, -0.5), (length, 0, -8))]
    x0, x1 = sorted((inner[0][0], inner[1][0]))
    z0, z1 = sorted((inner[0][2], inner[1][2]))
    blockers.box(x0, 0, z0, x1, EAVES + 0.6, z1, 'dark')


def curb(points, inside):
    for (x0, z0), (x1, z1) in zip(points, points[1:]):
        length = math.hypot(x1 - x0, z1 - z0)
        count = max(1, round(length / 0.95))
        dx, dz = (x1 - x0) / length, (z1 - z0) / length
        nx, nz = inside(dx, dz)
        for i in range(count):
            a, c = length * i / count + 0.004, length * (i + 1) / count - 0.004
            lift, push = rng.uniform(-0.006, 0.004), rng.uniform(-0.008, 0.008)
            corners = [(x0 + dx * s + nx * w, y, z0 + dz * s + nz * w) for s in (a, c) for y in (-0.1, FLOOR + 0.004 + lift) for w in (push, 0.24)]
            ground.hexa(corners, 'trim', 0.018, skip=((1, 0), (2, 1)), vary=0.1)


def streets():
    for z0, z1 in ((38, 45), (85, 91), (131, 138)):
        ground.quad([(-12, 0, z0), (38, 0, z0), (38, 0, z1), (-12, 0, z1)], (0, 1, 0), 'cobble')
    for x0, za, x1, zb in ((38, 30, 46, 72), (38, 98, 46, 145), (46, 30, 52, 145)):
        ground.quad([(x0, 0, za), (x1, 0, za), (x1, 0, zb), (x0, 0, zb)], (0, 1, 0), 'cobble')
    height = bpy.data.images.load(os.path.join(SOURCE, 'textures', 'cobblestone_floor_08', 'disp.jpg'))
    size = height.size[0]
    pixels = np.empty(size * size * 4, np.float32)
    height.pixels.foreach_get(pixels)
    pixels = pixels.reshape(size, size, 4)[:, :, 0]
    step = 0.036
    columns, rows = round(8 / step), round(26 / step)
    xs, zs = np.linspace(38, 46, columns + 1), np.linspace(72, 98, rows + 1)
    X, Z = np.meshgrid(xs, zs)
    level = pixels[(np.floor((-Z / 2 % 1) * size).astype(int)) % size, (np.floor((X / 2 % 1) * size).astype(int)) % size]
    edge = np.minimum.reduce([X - 38, 46 - X, Z - 72, 98 - Z])
    Y = (level - pixels.mean()) * 0.045 * np.clip(edge / 0.4, 0, 1)
    dy, dx = np.gradient(Y, zs, xs)
    normal = np.stack([-dx, np.ones_like(Y), -dy], -1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    points = np.stack([X, Y, Z], -1).reshape(-1, 3).tolist()
    n = columns + 1
    faces = [(r * n + c, r * n + c + 1, (r + 1) * n + c + 1, (r + 1) * n + c) for r in range(rows) for c in range(columns)]
    ground.add(points, normal.reshape(-1, 3).tolist(), faces, 'cobble', tint=(1, 1, 1))

    for x0, z0, x1, z1 in ((36, 45, 37.76, 85), (0, 84, 36, 84.76), (36, 91, 37.76, 131), (0, 91.24, 36, 92), (-12, 45.24, 0, 84.76), (0, 45.24, 36, 46)):
        ground.quad([(x0, FLOOR, z0), (x1, FLOOR, z0), (x1, FLOOR, z1), (x0, FLOOR, z1)], (0, 1, 0), 'paving')
    curb([(-12, 85), (38, 85)], lambda dx, dz: (0, -1))
    curb([(38, 85), (38, 45), (-12, 45)], lambda dx, dz: (-abs(dz), abs(dx)))
    curb([(-12, 91), (38, 91)], lambda dx, dz: (0, 1))
    curb([(38, 91), (38, 131)], lambda dx, dz: (-1, 0))
    curb([(52, 30), (52, 145)], lambda dx, dz: (1, 0))
    ground.quad([(52.24, FLOOR, 50), (70, FLOOR, 50), (70, FLOOR, 112), (52.24, FLOOR, 112)], (0, 1, 0), 'paving')
    for x0, z0, x1, z1 in ((70, 40, 148, 145), (52.24, 40, 70, 50), (52.24, 112, 70, 145), (52.24, -20, 148, 40), (-12, -20, 52.24, 30), (36, 145, 148, 190)):
        nx, nz = max(1, round((x1 - x0) / 3)), max(1, round((z1 - z0) / 3))
        xs, zs = np.linspace(x0, x1, nx + 1), np.linspace(z0, z1, nz + 1)
        points = [(x, FLOOR if x0 > 50 else 0, z) for z in zs for x in xs]
        faces = [(r * (nx + 1) + c, r * (nx + 1) + c + 1, (r + 1) * (nx + 1) + c + 1, (r + 1) * (nx + 1) + c) for r in range(nz) for c in range(nx)]
        far.add(points, [(0, 1, 0)] * len(points), faces, 'paving' if x0 > 50 else 'cobble', tint=(1, 1, 1))


def thin_tree(name):
    parts = library.load(name)
    _, mesh = parts[0]
    count = len(mesh.vertices)
    co = np.empty(count * 3, np.float32)
    mesh.vertices.foreach_get('co', co)
    co = co.reshape(-1, 3)
    loops = np.empty(len(mesh.loops), np.int32)
    mesh.loops.foreach_get('vertex_index', loops)
    starts = np.empty(len(mesh.polygons), np.int32)
    totals = np.empty(len(mesh.polygons), np.int32)
    slots = np.empty(len(mesh.polygons), np.int32)
    mesh.polygons.foreach_get('loop_start', starts)
    mesh.polygons.foreach_get('loop_total', totals)
    mesh.polygons.foreach_get('material_index', slots)
    edges = np.empty(len(mesh.edges) * 2, np.int32)
    mesh.edges.foreach_get('vertices', edges)
    edges = edges.reshape(-1, 2)
    label = np.arange(count)
    while True:
        low = np.minimum(label[edges[:, 0]], label[edges[:, 1]])
        new = label.copy()
        np.minimum.at(new, edges[:, 0], low)
        np.minimum.at(new, edges[:, 1], low)
        new = new[new]
        if (new == label).all():
            break
        label = new
    first = loops[starts]
    leaf = slots == 2
    draw = np.random.default_rng(3).random(count)
    twig = slots == 0
    keep = np.where(leaf, draw[label[first]] < 0.13, np.where(twig, draw[label[first]] < 0.2, True))
    ids, inverse = np.unique(label, return_inverse=True)
    center = np.stack([np.bincount(inverse, co[:, k]) / np.bincount(inverse) for k in range(3)], -1)[inverse]
    grown = np.zeros(count, bool)
    grown[loops[np.repeat(leaf, totals)]] = True
    co[grown] = center[grown] + (co[grown] - center[grown]) * 2.5
    mesh.vertices.foreach_set('co', co.ravel())
    import bmesh
    b = bmesh.new()
    b.from_mesh(mesh)
    b.faces.ensure_lookup_table()
    bmesh.ops.delete(b, geom=[b.faces[i] for i in np.flatnonzero(~keep)], context='FACES')
    b.to_mesh(mesh)
    b.free()
    obj = bpy.data.objects.new('tree', mesh)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    wood = obj.vertex_groups.new(name='wood')
    wood.add(sorted({v for f in mesh.polygons if f.material_index != 2 for v in f.vertices}), 1, 'REPLACE')
    thin = obj.modifiers.new('thin', 'DECIMATE')
    thin.ratio = 0.62
    thin.vertex_group = 'wood'
    small = bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(obj)
    library.originals[name] = [(parts[0][0], small)]
    print('BUILT tree', len(small.polygons))


def trees():
    thin_tree('jacaranda_tree')
    shared = None
    for x, z, yaw, scale in ((58, 66, 0.4, 0.46), (60, 84, 2.4, 0.52), (58, 103, 4.1, 0.44), (74, 74, 1.4, 0.5), (76, 96, 5.2, 0.5)):
        for obj in library.place('jacaranda_tree', x, FLOOR, z, yaw, scale, group='tree'):
            shared = shared or obj.data
            obj.data = shared
        library.solid(x - 0.35, z - 0.35, x + 0.35, z + 0.35, 0, 4)
        ring = [(x + 1.1 * math.cos(t), z + 1.1 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 17)[:-1]]
        ground.sweep(ring, [[(0, 0.1), (0, 0.42)], [(0, 0.42), (-0.03, 0.45)], [(-0.03, 0.45), (-0.27, 0.45)], [(-0.27, 0.45), (-0.3, 0.42)], [(-0.3, 0.42), (-0.3, 0.3)]], 'trim', closed=True)
        ground.add([(x, 0.36, z)] + [(x + 0.85 * math.cos(t), 0.34, z + 0.85 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 17)[:-1]], [(0, 1, 0)] * 17, [(0, i + 1, (i + 1) % 16 + 1) for i in range(16)], 'cobble', tint=(0.35, 0.25, 0.18))
        library.solid(x - 1, z - 1, x + 1, z + 1, 0, 0.5)


def decorate():
    p = library.place
    E, W, S, N = math.pi / 2, -math.pi / 2, 0, math.pi
    for frame, u, wide in CASTLE:
        x, y, z = frame.point((u + 0.05 * wide / 2, FLOOR, -0.24))
        yaw = math.atan2(frame.out[0], frame.out[2])
        p('large_castle_door', x, y, z, yaw, (wide / 1.95, 1, 0.97))
    for z0 in BLOCKS:
        for i in range(0, BAYS, 2):
            z = z0 + 0.5 + SPACING * (i + 1)
            p('lantern_chandelier_01', 32.55, 3.44, z, 0.3 * i, 0.95, group='lamps')
            fine.tube([(32.55, 3.43, z), (32.55, 3.66, z)], 0.008, 'iron', tint=(1, 1, 1))
            bulb((32.55, 3.44 - 0.52, z), 0.05, 34)
    for z0, column_index in ((46, 12), (46, 8), (46, 4), (46, 0), (92, 0), (92, 4), (92, 8)):
        p('street_lamp_02', 36.0, 2.75, z0 + SPACING * column_index + 0.5, E, 0.8, group='lamps')

    p('outdoor_table_chair_set_01', 33.95, FLOOR, 74.6, 0.15)
    p('outdoor_table_chair_set_01', 33.9, FLOOR, 77.9, 3.0)
    p('outdoor_table_chair_set_01', 33.95, FLOOR, 81.0, 0.35)
    for z in (74.6, 77.9, 81.0):
        library.solid(33.5, z - 0.8, 34.4, z + 0.8, 0, 0.8)
        p('potted_plant_04', 33.95, FLOOR + 0.735, z - 0.02, z, 0.75)
    p('standing_chalkboard_01', 31.2, FLOOR, 79.6, 0.45, 0.8)
    library.solid(30.8, 79.2, 31.6, 80, 0, 1.1)
    p('potted_plant_02', 30.5, FLOOR, 75.35, 0.5, 1.15, group='plants')
    p('potted_plant_01', 30.5, FLOOR, 79.0, 2.1, 1.05, group='plants')
    p('potted_plant_02', 34.65, FLOOR, 83.0, 2.4, 1.2, group='plants')
    p('potted_plant_01', 34.72, FLOOR, 71.3, 4.1, 1.1, group='plants')
    p('potted_plant_02', 34.7, FLOOR, 61.8, 1.2, 1.05, group='plants')
    p('potted_plant_02', 30.6, FLOOR, 93.0, 3.4, 1.2, group='plants')
    p('potted_plant_01', 34.7, FLOOR, 98.4, 0.2, 1.1, group='plants')
    for x, z in ((30.5, 75.35), (30.5, 79), (34.65, 83), (34.72, 71.3), (34.7, 61.8), (30.6, 93)):
        library.solid(x - 0.25, z - 0.25, x + 0.25, z + 0.25, 0, 0.9)
    p('wooden_display_shelves_01', 30.28, FLOOR, 61.7, S)
    p('wooden_display_shelves_01', 30.28, FLOOR, 67.1, S)
    for z in (61.7, 67.1):
        library.solid(30, z - 0.55, 30.5, z + 0.55, 0, 1.6)
        for y in (0.41, 0.78, 1.16, 1.56):
            for k in (-0.35, 0, 0.35):
                ware((30.28, FLOOR + y + 0.012, z + k), 0.32)
    stack = [('plastic_crate_02', 31.15, 62.75, 0.2), ('plastic_crate_02', 31.2, 66.45, 1.4), ('wicker_basket_01', 31.0, 66.95, 1.5)]
    for k, (name, x, z, yaw) in enumerate(stack):
        p('wooden_crate_01', x, FLOOR, z, yaw, 0.85)
        p(name, x, FLOOR + 0.29, z, yaw + 0.1, 1.05)
        fruit = ('food_lime_01', 'food_pomegranate_01', 'food_avocado_01')[k]
        for i in range(34 if k == 0 else 16):
            a, r = rng.uniform(0, 6.3), math.sqrt(rng.random())
            fx, fz = r * math.cos(a) * 0.2, r * math.sin(a) * 0.14
            c, s = math.cos(yaw + 0.1), math.sin(yaw + 0.1)
            height = FLOOR + 0.29 + (0.17 if k < 2 else 0.05) + 0.05 * (1 - r) + rng.uniform(0, 0.02)
            p(fruit, x + fx * c + fz * s, height, z - fx * s + fz * c, rng.uniform(0, 6), 1.05, group='fruit', tilt=Matrix.Rotation(rng.uniform(0.6, 1.7), 4, 'X'))
        library.solid(x - 0.35, z - 0.25, x + 0.35, z + 0.25, 0, 0.6)
    p('folding_wooden_stool', 31.3, FLOOR, 61.3, 0.6)
    p('cardboard_box_01', 30.6, FLOOR, 68.4, 0.3)
    p('cardboard_box_01', 30.45, FLOOR + 0.33, 68.45, 0.75, 0.85)
    p('hand_truck', 30.35, FLOOR, 70.1, E, 0.95)
    p('plastic_monobloc_chair_01', 31.0, FLOOR, 100.4, 1.2)
    p('plastic_monobloc_chair_01', 31.1, FLOOR, 101.6, 1.9)
    p('painted_wooden_bench', 30.35, FLOOR, 57.2, E)
    p('metal_trash_can', 30.6, FLOOR, 95.3, 0.5, only=('_rust', '_rust_handle_left', '_rust_handle_right'), center=False)
    p('utility_box_01', 36.6, FLOOR, 92.6, E)
    library.solid(36.3, 92.3, 36.9, 92.9, 0, 1.2)

    arcade.box(24.9, FLOOR, 76.4, 25.6, 1.2, 81.6, 'planks', 0.01, turn=True)
    arcade.box(24.8, 1.2, 76.3, 25.7, 1.26, 81.7, 'timber', 0.01)
    for y in (1.5, 2.0, 2.5):
        arcade.box(24.02, y, 76.4, 24.3, y + 0.04, 81.6, 'planks', 0.005)
        for i in range(14):
            z = 76.7 + i * 0.36 + rng.uniform(-0.05, 0.05)
            if i % 3:
                p('wine_bottles_01', 24.16, y + 0.041, z, 0, 1, only=(rng.choice(['alsace', 'bordeaux', 'burgundy', 'champagne']),), center=True)
            else:
                ware((24.16, y + 0.041, z), 0.4)
    p('wooden_display_shelves_01', 27.9, FLOOR, 75.42, W, 1.1)
    for y in (0.41, 0.78, 1.16, 1.56):
        for k in (-0.36, 0, 0.36):
            ware((27.9 + k, FLOOR + (y + 0.012) * 1.1, 75.45), 0.36)
    arcade.box(26.1, 1.35, 75.21, 27.05, 2.45, 75.25, 'timber', 0.008, tint=(0.5, 0.4, 0.33))
    arcade.quad([(26.17, 1.42, 75.255), (26.98, 1.42, 75.255), (26.98, 2.38, 75.255), (26.17, 2.38, 75.255)], (0, 0, 1), 'poster', uvs=[(0, 0), (1, 0), (1, 1), (0, 1)])
    p('outdoor_table_chair_set_01', 27.9, FLOOR, 81.2, 1.2)
    p('outdoor_table_chair_set_01', 27.6, FLOOR, 76.6, 0.2)
    for z in (77.2, 79.2, 81.2):
        bulb((26.6, 2.6, z), 0.06, 45)
        fine.tube([(26.6, 2.68, z), (26.6, 3.5, z)], 0.006, 'iron', tint=(1, 1, 1))
    bulb((26.8, 2.6, 64.6), 0.06, 60)
    fine.tube([(26.8, 2.68, 64.6), (26.8, 3.5, 64.6)], 0.006, 'iron', tint=(1, 1, 1))
    for z in (62.6, 64.2, 65.8, 67.2):
        p('wooden_display_shelves_01', 24.3, FLOOR, z, S, 1.15)
        for y in (0.41, 0.78, 1.16, 1.56):
            for k in (-0.38, 0, 0.38):
                ware((24.32, FLOOR + (y + 0.012) * 1.15, z + k), 0.38)
    p('covered_car', 48.9, 0, 66.5, 0.03)
    library.solid(47.9, 64.2, 49.9, 68.8, 0, 1.45)
    p('water_manhole_cover', 42.6, 0.005, 88.0, 0.4, 1.1)

    for z in (58, 75, 93, 110):
        p('street_lamp_01', 53.2, FLOOR, z, 0, 1.15, group='lamps')
        library.solid(53.05, z - 0.15, 53.35, z + 0.15, 0, 4)
    for x, z in ((56, 75), (56, 93.4)):
        for part in ('seat', 'seat_back', 'crossbar', 'arm_rest_01', 'back_support_l', 'back_support_r', 'legs_single'):
            p('modular_street_seating', x, FLOOR, z, E, 1.1, only=(part,))
        library.solid(x - 0.4, z + 0.2, x + 0.4, z + 2.7, 0, 0.9)

    for k, z in enumerate((49.3, 58.6, 67.8, 77.1, 94.9, 104.1)):
        p('planter_box_02', 36.62, FLOOR, z + 0.02, E, 1.0)
        library.solid(36.35, z - 0.65, 36.9, z + 0.65, 0, 0.9)
        for i in range(3):
            p('periwinkle_plant', 36.62, FLOOR + 0.36, z - 0.4 + 0.4 * i, i + k, 1.15, only=('_01_LOD0', '_02_LOD0')[i % 2:][:1], group='plants', center=True)
    for block_z in BLOCKS:
        for i in range(0, BAYS, 2):
            z = block_z + 0.5 + SPACING * (i + 0.5)
            if (i + block_z) % 4:
                for k in (-0.45, 0.45):
                    p('planter_pot_clay', 36.42, UPPER + 0.12, z + k, 0, 1.1)
                    p('fern_02', 36.42, UPPER + 0.34, z + k, k * 7, 0.55, only=('_a',) if k < 0 else ('_d',), group='plants', center=True)
    for x in (3, 8, 18, 23, 33):
        p('planter_pot_clay', x + 0.4, UPPER + 0.12, 84.4, 0, 1.2)
        p('fern_02', x + 0.4, UPPER + 0.36, 84.4, x, 0.6, only=('_b',), group='plants', center=True)


def stall(x, z):
    wide, deep = 2.6, 1.7
    for i in (-1, 1):
        for j in (-1, 1):
            city.box(x + i * wide / 2 - 0.035, 0, z + j * deep / 2 - 0.035, x + i * wide / 2 + 0.035, 2.35 if j < 0 else 2.15, z + j * deep / 2 + 0.035, 'timber', 0.006, turn=True)
    city.box(x - wide / 2, 0.78, z - deep / 2, x + wide / 2, 0.83, z + deep / 2, 'planks', 0.008)
    for i in range(9):
        a = x - wide / 2 + wide * i / 9
        city.box(a + 0.008, 0.12, z + deep / 2 - 0.02, a + wide / 9 - 0.008, 0.78, z + deep / 2, 'planks', 0.005, turn=True, vary=0.15)
        for side in (-1, 1):
            if i < 6:
                b = z - deep / 2 + deep * i / 6
                city.box(x + side * wide / 2 - 0.01, 0.12, b + 0.008, x + side * wide / 2 + 0.01, 0.78, b + deep / 6 - 0.008, 'planks', 0.005, turn=True, vary=0.15)
    count, steps = 16, 10
    for i in range(count):
        a, c = (x - wide / 2 - 0.25 + (wide + 0.5) * k / count for k in (i, i + 1))
        tint = (0.05, 0.27, 0.3) if i % 2 else (1.15, 1.05, 0.9)
        points = []
        for k in range(steps + 1):
            t = k / steps
            for u in (a, c):
                points.append((u, 2.42 - 0.24 * t - 0.09 * math.sin(math.pi * t) * (0.6 + 0.4 * math.sin(math.pi * (u - x) / wide + 1.5)), z - deep / 2 - 0.25 + (deep + 0.6) * t))
        city.add(points, [(0, 1, 0)] * len(points), [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(steps)], 'canvas', tint=tint)
        for end, n in ((points[-2:], 1), (points[:2], -1)):
            drop = [end[0], end[1], (c, end[1][1] - 0.17, end[1][2]), ((a + c) / 2, end[1][1] - 0.23, end[1][2]), (a, end[0][1] - 0.17, end[0][2])]
            city.add(drop, [(0, 0, n)] * 5, [(0, 1, 2, 3, 4)], 'canvas', tint=tint)
    p = library.place
    fruits = ('food_lime_01', 'food_pomegranate_01', 'food_avocado_01', 'lemon', 'food_lime_01')
    for k, fruit in enumerate(fruits):
        cx = x - 1.03 + 0.515 * k
        for row in (0, 1):
            cz = z + 0.55 - 0.45 * row
            kind = fruits[(k + 2 * row) % 5]
            p('plastic_crate_02', cx, 0.83 + 0.09 * row, cz, 0.0 if row else math.pi, 0.95)
            for i in range(26):
                fx, fz = rng.uniform(-0.19, 0.19), rng.uniform(-0.14, 0.14)
                lift = 0.19 + 0.05 * (1 - abs(fx) / 0.2) * (1 - abs(fz) / 0.15) + rng.uniform(-0.015, 0.02)
                p(kind, cx + fx, 0.83 + 0.09 * row + lift, cz + fz, rng.uniform(0, 6), 1.05, group='fruit', tilt=Matrix.Rotation(rng.uniform(0.6, 1.7), 4, 'X'))
    for k, (bx, bz, name) in enumerate(((-1.75, 0.6, 'potted_plant_02'), (1.7, 0.75, 'potted_plant_01'), (1.75, 0.1, 'potted_plant_02'))):
        p(name, x + bx, 0, z + bz, k * 2.1, 1.0, group='plants')
    p('wooden_crate_01', x + 0.4, 0, z + 1.35, 0.15, 0.95)
    p('wicker_basket_02', x + 0.25, 0.32, z + 1.35, 0.4, 1.2, only=('_base',))
    p('folding_wooden_stool', x - 0.5, 0, z - 1.35, 0.6)
    p('cardboard_box_01', x + 0.8, 0, z - 1.2, 0.2, 1.1)
    library.solid(x - 1.35, z - 0.9, x + 1.35, z + 0.9, 0, 2.4)


def bunting():
    for k, x in enumerate((8, 13, 18.5, 24, 29, 34.4)):
        y0, y1, sag = 7.5 + 0.3 * (k % 2), 7.4, 0.75
        rope = [(x + 0.35 * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), 84 + 8 * t) for t in np.linspace(0, 1, 33)]
        fine.tube(rope, 0.004, 'iron', sides=4, tint=(1, 1, 1))
        count = 17
        for i in range(count):
            t0, t1 = (i + 0.08) / count, (i + 0.92) / count
            a, b = (np.array((x + 0.35 * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), 84 + 8 * t)) for t in (t0, t1))
            swing, bend = rng.uniform(-0.12, 0.16), rng.uniform(-0.05, 0.05)
            points, normals, uvs = [], [], []
            for r in range(5):
                for c in range(5):
                    s, q = c / 4, r / 4
                    point = a * (1 - s) + b * s + np.array((swing * q + bend * math.sin(q * 3 + s * 4), -0.36 * q, 0))
                    points.append(tuple(point))
                    normals.append((1, 0, 0))
                    uvs.append((s, 1 - q))
            faces = [(r * 5 + c, r * 5 + c + 1, r * 5 + c + 6, r * 5 + c + 5) for r in range(4) for c in range(4)]
            fine.add(points, normals, faces, f'paper{(i + k) % 5}', uvs=uvs, tint=(1, 1, 1))
    for x, z, X, Z, y in ((36, 60, 53.2, 58, 6.6), (36, 78, 53.2, 75, 6.8), (36, 97, 53.2, 93, 6.7)):
        rope = [(x + (X - x) * t, y + (4.2 - y) * t - 1.0 * 4 * t * (1 - t) * 0.5, z + (Z - z) * t) for t in np.linspace(0, 1, 25)]
        fine.tube(rope, 0.009, 'iron', sides=5, tint=(1, 1, 1))


def awning(z, x0, x1, y, out, frame):
    count, steps = round((x1 - x0) / 0.2), 10
    def sheet(u, t):
        return (u, y - 0.62 * t - 0.05 * math.sin(math.pi * t) - 0.012 * math.sin(u * 7 + t * 5) * t, 0.05 + out * t)
    for i in range(count):
        a, c = (x0 + (x1 - x0) * k / count for k in (i, i + 1))
        tint = (0.62, 0.07, 0.05) if i % 2 else (1.15, 1.05, 0.9)
        points = [sheet(u, t / steps) for t in range(steps + 1) for u in (a, c)]
        slope = np.array((0, out, 0.62))
        n = tuple(slope / np.linalg.norm(slope))
        city.add(points, [n] * len(points), [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(steps)], 'canvas', tint=tint, frame=frame)
        lip = [sheet(a, 1), sheet(c, 1)]
        flap = [lip[0], lip[1], (c, lip[1][1] - 0.2, lip[1][2]), ((a + c) / 2, lip[0][1] - 0.26, lip[0][2] + 0.01), (a, lip[0][1] - 0.2, lip[0][2])]
        city.add(flap, [(0, 0, 1)] * 5, [(0, 1, 2, 3, 4)], 'canvas', tint=tint, frame=frame)
    for u in (x0 + 0.03, x1 - 0.03):
        fine.tube([frame.point(p) for p in ((u, y - 0.75, 0.03), (u, y - 0.67, out))], 0.012, 'iron', tint=(1, 1, 1))


def compose(dress):
    for z0 in BLOCKS:
        block(z0)
    neighbour(Frame((0, 0, 38), (1, 0, 0), (0, 0, 1)), 36, 'cream')
    neighbour(Frame((36, 0, 38), (0, 0, -1), (1, 0, 0)), 38, 'cream')
    neighbour(Frame((-12, 0, 130), (0, 0, -1), (1, 0, 0)), 92, 'ochre', 2.2)
    neighbour(Frame((36, 0, 138), (-1, 0, 0), (0, 0, -1)), 48, 'plaster')
    streets()
    trees()
    decorate()
    stall(42.2, 79.6)
    bunting()
    awning(84, 20 - 0.2, 23.2, 3.45, 1.15, Frame((0, 0, 84), (1, 0, 0), (0, 0, 1)))
    awning(84, 25.2, 28, 3.45, 1.1, Frame((0, 0, 84), (1, 0, 0), (0, 0, 1)))
    awning(92, 13 - 0.2, 16.2, 3.45, 1.15, Frame((36, 0, 92), (-1, 0, 0), (0, 0, -1)))
    dress()
    built = {}
    for b in (arcade, city, ground, fine, far, glow, blockers):
        obj = b.build()
        obj['group'] = b.name
        built[b.name] = obj
    return built
