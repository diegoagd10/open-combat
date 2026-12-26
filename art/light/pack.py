import json
import os

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
AREA = json.load(open(os.path.join(HERE, 'area.json')))
NX, NY, NZ = (round(s / AREA['cell']) for s in AREA['size'])
AXES = [(3, 1), (3, -1), (1, 1), (1, -1), (2, 1), (2, -1)]
LAMPS = float(os.environ.get('LAMPS', 0.3))
BOUNCE = float(os.environ.get('BOUNCE', 2.4))
SKY = float(os.environ.get('SKY', 1))
WHITE = 0.3
LIFT = 0.72
PIVOT = 0.42
FILL = np.array([0.036, 0.041, 0.058])

bake = np.load(os.path.join(HERE, 'source', 'bake.npz'))
shape = (6, NY, NZ, NX)
lamps = bake['lamps'] * LAMPS + bake['indirect'] * BOUNCE
lamps = lamps + (lamps @ [0.2126, 0.7152, 0.0722])[..., None] * WHITE - lamps * WHITE
light = (bake['sky'] * SKY + FILL + lamps).reshape(*shape, 3)
luma = light @ [0.2126, 0.7152, 0.0722]
light = light * np.power(np.maximum(luma, 1e-4) / PIVOT, LIFT - 1)[..., None]
direct = bake['lamps'].sum(-1).reshape(shape)
full = bake['unblocked'].sum(-1).reshape(shape)
shade = np.clip(1.7 * (direct + 0.004) / (full + 0.004), 0, 1)
blocked = bake['blocked'].reshape(shape).astype(bool)
data = np.concatenate([light, shade[..., None]], -1)


def carry(face, axis, sign):
    values = np.moveaxis(data[face], axis - 1, 0).copy()
    closed = np.moveaxis(blocked[face], axis - 1, 0).copy()
    order = range(len(values) - 2, -1, -1) if sign > 0 else range(1, len(values))
    chain = np.zeros(values.shape[1:-1], int)
    for n in order:
        chain = np.where(closed[n], chain + 1, 0)
        take = closed[n] & (chain <= 6)
        values[n][take] = values[n + sign][take]
    data[face] = np.moveaxis(values, 0, axis - 1)


for face, (axis, sign) in enumerate(AXES):
    carry(face, axis, sign)

smooth = data.copy()
for axis in (1, 2, 3):
    ahead = np.roll(smooth, 1, axis)
    behind = np.roll(smooth, -1, axis)
    near = [np.clip(1 - np.abs(np.log((other + 0.02) / (smooth + 0.02))).max(-1, keepdims=True) * 2.5, 0, 1) * 0.5 for other in (ahead, behind)]
    smooth = (smooth + ahead * near[0] + behind * near[1]) / (1 + near[0] + near[1])

codes = np.round(np.sqrt(np.clip(smooth[..., :3] / AREA['peak'], 0, 1)) * 255).astype(np.uint8)
shades = np.repeat(np.round(smooth[..., 3:] * 255).astype(np.uint8), 3, -1)
sheet = np.concatenate([codes, shades]).transpose(0, 2, 1, 3, 4).reshape(12 * NZ, NY * NX, 3)
sheet.tofile(os.path.join(HERE, 'source', 'sheet.rgb'))
print('PACKED', sheet.shape, 'clipped', float((smooth[..., :3] > AREA['peak']).mean()))
