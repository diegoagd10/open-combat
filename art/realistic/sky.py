import json
import os

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
image = bpy.data.images.load(os.path.join(HERE, 'source', 'hdri', 'palermo_square', 'palermo_square.hdr'))
w, h = image.size
data = np.empty(w * h * 4, np.float32)
image.pixels.foreach_get(data)
data = data.reshape(h, w, 4)[::-1, :, :3]
data = data[:int(h * 0.54)]


def erase_sign(data):
    across = [2380, 2400, 2500, 2650, 2890, 3110, 3250, 3350, 3490, 3525]
    middle = [1407, 1402, 1364, 1314, 1245, 1205, 1194, 1190, 1187, 1187]
    noise = np.random.default_rng(2)
    for x in range(2378, 3525):
        if 3186 < x < 3296:
            continue
        y = int(np.interp(x, across, middle))
        a, b = y - 27, y + 27
        above = np.median(data[a - 5:a, x - 3:x + 4], (0, 1))
        below = np.median(data[b:b + 5, x - 3:x + 4], (0, 1))
        t = np.linspace(0, 1, b - a)[:, None]
        data[a:b, x] = (above * (1 - t) + below * t) * noise.normal(1, 0.018, (b - a, 1))


erase_sign(data)
print('SKY', w, h, np.percentile(data.max(-1), [50, 90, 99, 99.9, 100]))
top = float(np.percentile(data.max(-1), 99.8))
share = np.clip(data / top, 0, 1)
coded = np.where(share <= 0.0031308, share * 12.92, 1.055 * np.power(np.maximum(share, 1e-8), 1 / 2.4) - 0.055)
coded += (np.random.default_rng(1).random(coded.shape, np.float32) - 0.5) / 255
np.clip(coded * 255 + 0.5, 0, 255).astype(np.uint8).tofile(os.path.join(HERE, 'source', 'sky.rgb'))
with open(os.path.join(HERE, 'game', 'sky.json'), 'w') as f:
    json.dump({'range': top, 'share': data.shape[0] / h, 'width': w, 'height': data.shape[0]}, f)
