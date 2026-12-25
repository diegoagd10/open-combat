import colibri from '../../art/audio/zocalo/colibri.mp3?url';
import garza from '../../art/audio/zocalo/garza.mp3?url';
import jaguar from '../../art/audio/zocalo/jaguar.mp3?url';
import body from '../../art/audio/zocalo/impacto-personaje.mp3?url';
import metal from '../../art/audio/zocalo/impacto-metal.mp3?url';
import stone from '../../art/audio/zocalo/impacto-muro.mp3?url';
import wood from '../../art/audio/zocalo/impacto-madera.mp3?url';

const FILES = { colibri, garza, jaguar, body, metal, stone, wood };
export type Sound = keyof typeof FILES;

export class Sounds {
  on = true;
  private context: AudioContext | null = null;
  private readonly buffers = new Map<Sound, AudioBuffer>();

  unlock(): void {
    if (this.context) {
      void this.context.resume();
      return;
    }
    const context = new AudioContext();
    this.context = context;
    for (const [name, url] of Object.entries(FILES)) {
      fetch(url)
        .then((response) => response.arrayBuffer())
        .then((data) => context.decodeAudioData(data))
        .then((buffer) => this.buffers.set(name as Sound, buffer))
        .catch(() => undefined);
    }
  }

  play(name: Sound, volume: number, pan = 0, rate = 1): void {
    const buffer = this.buffers.get(name);
    if (!this.on || !this.context || !buffer) return;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
    const gain = this.context.createGain();
    gain.gain.value = volume;
    const panner = this.context.createStereoPanner();
    panner.pan.value = pan;
    source.connect(gain).connect(panner).connect(this.context.destination);
    source.start();
  }
}
