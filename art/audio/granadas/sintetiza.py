import os, subprocess, sys, wave
import numpy as np

RATE = 48000
OUT = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(11)


def t(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def band(signal, low, high, soft=0.25):
    size = len(signal)
    freq = np.fft.rfftfreq(size, 1 / RATE)
    gain = 1 / (1 + (np.maximum(freq, 1e-3) / high) ** (2 / soft))
    if low > 0:
        gain *= 1 / (1 + (low / np.maximum(freq, 1e-3)) ** (2 / soft))
    return np.fft.irfft(np.fft.rfft(signal) * gain, size)


def noise(seconds):
    return rng.standard_normal(int(seconds * RATE))


def place(base, sound, at, gain=1.0):
    start = int(at * RATE)
    end = min(len(base), start + len(sound))
    base[start:end] += sound[: end - start] * gain


def echo(signal, seconds, amount, low=80, high=5000):
    time = t(seconds)
    tail = band(noise(seconds), low, high) * np.exp(-time * 5 / seconds)
    tail /= np.sqrt(np.sum(tail**2))
    size = len(signal) + len(tail)
    wet = np.fft.irfft(np.fft.rfft(signal, size) * np.fft.rfft(tail, size), size)
    out = np.zeros(size)
    out[: len(signal)] = signal
    return out + wet * amount


def sweep(start, end, seconds, bend=6):
    time = t(seconds)
    return np.sin(2 * np.pi * np.cumsum(end + (start - end) * np.exp(-bend * time / seconds)) / RATE)


def save(name, signal, peak=0.9, fade=0.02):
    ends = int(fade * RATE)
    signal[-ends:] *= np.linspace(1, 0, ends)
    signal = signal / np.max(np.abs(signal)) * peak
    path = os.path.join(sys.argv[1], name + '.wav')
    with wave.open(path, 'wb') as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((signal * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-b:a', '160k', os.path.join(OUT, name + '.mp3')], check=True)


def pinata():
    time = t(1.6)
    crack = band(noise(1.6), 700, 9000) * np.exp(-time * 38)
    roar = band(noise(1.6), 40, 900) * np.exp(-time * 6.5) * 2.6
    low = sweep(120, 34, 1.6, 9) * np.exp(-time * 5) * 1.9
    body = np.tanh((crack * 1.3 + roar + low) * 1.5)
    out = echo(body, 1.9, 0.5, 60, 2600)
    for i, pitch in enumerate((784, 988, 1175, 1568)):
        chime = t(0.7)
        place(out, np.sin(2 * np.pi * pitch * chime) * np.exp(-chime * 9), 0.1 + i * 0.05, 0.09)
    save('pinata', out, 0.97, 0.3)


def confeti():
    out = np.zeros(int(1.5 * RATE))
    for _ in range(150):
        size = rng.uniform(0.004, 0.018)
        tick = band(noise(size), 2200, 12000) * np.exp(-t(size) * 260)
        place(out, tick, min(1.4, rng.exponential(0.36)), rng.uniform(0.2, 1))
    save('confeti', out, 0.7)


def copal():
    time = t(3.4)
    rise = np.minimum(1, time / 0.06)
    hiss = band(noise(3.4), 900, 7500) * rise * (0.25 + np.exp(-time * 1.5))
    breath = band(noise(3.4), 90, 520) * rise * np.exp(-time * 1.1) * 2.2
    wave_ = 1 + 0.25 * np.sin(2 * np.pi * 5.3 * time + 2 * np.sin(2 * np.pi * 0.9 * time))
    out = (hiss + breath) * wave_ * np.minimum(1, (3.4 - time) / 1.2)
    pop = t(0.25)
    place(out, sweep(260, 70, 0.25) * np.exp(-pop * 20), 0, 3.2)
    place(out, band(noise(0.25), 300, 3000) * np.exp(-pop * 45), 0, 3)
    save('copal', out, 0.85)


def cempasuchil():
    time = t(1.2)
    crack = band(noise(1.2), 1200, 13000) * np.exp(-time * 30) * 2
    thump = sweep(210, 60, 1.2, 12) * np.exp(-time * 13) * 1.6
    shine = sum(np.sin(2 * np.pi * pitch * time) * np.exp(-time * rate) * 0.32 for pitch, rate in ((2093, 5), (3136, 6), (4186, 8), (5274, 10)))
    save('cempasuchil', echo(np.tanh((crack + thump) * 1.4) + shine, 1.1, 0.35, 300, 7000), 0.95, 0.2)


def zumbido():
    time = t(2.6)
    tone = np.sin(2 * np.pi * 3150 * time) + 0.5 * np.sin(2 * np.pi * 3163 * time) + 0.18 * np.sin(2 * np.pi * 6300 * time)
    save('zumbido', tone * np.minimum(1, time / 0.03) * np.exp(-time * 1.5), 0.6, 0.4)


def mecha():
    time = t(0.09)
    save('mecha', (np.sin(2 * np.pi * 1760 * time) + 0.35 * np.sin(2 * np.pi * 3520 * time)) * np.minimum(1, time / 0.004) * np.exp(-time * 26), 0.7)


def rebote():
    time = t(0.22)
    tap = band(noise(0.22), 500, 5200) * np.exp(-time * 95)
    knock = sweep(420, 190, 0.22) * np.exp(-time * 42)
    rattle = sum(np.sin(2 * np.pi * pitch * time) * np.exp(-time * 60) for pitch in (910, 1390, 2270)) * 0.25
    save('rebote', tap + knock + rattle, 0.8)


def lanzar():
    time = t(0.42)
    shape = np.sin(np.pi * np.minimum(1, time / 0.42)) ** 2.4
    out = np.zeros_like(time)
    for low, high, centre in ((250, 900, 0.14), (600, 2200, 0.2), (300, 1200, 0.28)):
        out += band(noise(0.42), low, high) * np.exp(-(((time - centre) / 0.07) ** 2))
    save('lanzar', out * shape, 0.6)


def voice(seconds, pitch, formants):
    time = t(seconds)
    phase = np.cumsum(pitch * (1 + 0.35 * np.exp(-time * 22)) * (1 + 0.03 * band(noise(seconds), 0, 60))) / RATE
    source = (phase % 1 - 0.5) * 0.5 + noise(seconds) * 0.85
    out = np.zeros_like(time)
    for centre, width, gain in formants:
        out += band(source, centre - width, centre + width, 0.5) * gain
    return out


def tos(name, pitch, formants):
    out = np.zeros(int(2.0 * RATE))
    for at, seconds, gain in ((0.12, 0.3, 1), (0.52, 0.24, 0.8), (1.18, 0.34, 0.95)):
        time = t(seconds)
        burst = voice(seconds, pitch * rng.uniform(0.92, 1.08), formants)
        shape = np.minimum(1, time / 0.006) * (np.exp(-time * 26) + 0.38 * np.exp(-(((time - 0.1) / 0.06) ** 2)))
        place(out, np.tanh(burst / np.std(burst) * 0.8) * shape, at, gain)
    save(name, echo(band(out, 160, 6500), 0.25, 0.12), 0.8, 0.1)


for make in (pinata, confeti, copal, cempasuchil, zumbido, mecha, rebote, lanzar):
    make()
tos('tos-hombre', 128, ((560, 130, 1.5), (1150, 200, 1.0), (2500, 500, 0.6)))
tos('tos-mujer', 215, ((680, 150, 1.5), (1450, 250, 1.0), (3000, 600, 0.6)))
