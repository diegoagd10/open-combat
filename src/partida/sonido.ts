import * as THREE from 'three';
import type { Fighter } from './combatiente';
import type { WeaponName } from './datos';

// The short loops are WAV: MP3 leaves a gap when it repeats.
const FILES = import.meta.glob<string>(
  [
    '../../art/audio/zocalo/{colibri,jaguar,garza,recarga-colibri,recarga-jaguar,recarga-garza,guardar,sacar,gatillo,salto,caida,esquive-lateral}.mp3',
    '../../art/audio/zocalo/{impacto-muro,impacto-madera,impacto-metal,impacto-personaje,muerte,dano-hombre-1,dano-hombre-2,dano-hombre-3}.mp3',
    '../../art/audio/zocalo/{dano-mujer-1,dano-mujer-2,dano-mujer-3,inicio,acierto,baja,aliado,pulso,regreso,ultima}.mp3',
    '../../art/audio/zocalo/{exploracion,combate,espera,victoria,derrota,intro,zocalo}.mp3',
    '../../art/audio/zocalo/{pasos,correr,latido}.wav',
  ],
  { query: '?url', import: 'default', eager: true },
);

const GRENADE_FILES = import.meta.glob<string>('../../art/audio/granadas/*.mp3', { query: '?url', import: 'default', eager: true });

type Song = 'intro' | 'exploracion' | 'combate' | 'espera' | 'victoria' | 'derrota';
const LOOPED: readonly Song[] = ['exploracion', 'combate'];
const STEPS_HEARD = 20;
const SHOTS_HEARD = 80;

const nameOf = (path: string) => path.split('/').pop()!.split('.')[0];

interface Steps {
  kind: 'pasos' | 'correr';
  source: AudioBufferSourceNode;
  panner: PannerNode;
  gain: GainNode;
}

export class Soundscape {
  private readonly context = new AudioContext();
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly world: GainNode;
  private readonly flat: GainNode;
  private readonly songs: GainNode;
  private readonly muffle: BiquadFilterNode;
  private readonly steps = new Map<Fighter, Steps>();
  private readonly reloads = new Map<Fighter, AudioBufferSourceNode[]>();
  private readonly lastHurt = new Map<Fighter, number>();
  private song: { name: Song; source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private wanted: Song | null = null;
  private heart: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private readonly ear = new THREE.Vector3();

  private readonly coughs = new Map<Fighter, number>();
  private readonly sources: Record<string, string>;

  constructor(music: number, effects: number, grenades = false) {
    this.sources = grenades ? { ...FILES, ...GRENADE_FILES } : FILES;
    const { context } = this;
    const bus = (volume: number, to: AudioNode) => {
      const gain = context.createGain();
      gain.gain.value = volume;
      gain.connect(to);
      return gain;
    };
    this.muffle = context.createBiquadFilter();
    this.muffle.type = 'lowpass';
    this.muffle.frequency.value = 20000;
    this.muffle.connect(context.destination);
    this.world = bus(effects, this.muffle);
    this.flat = bus(effects, context.destination);
    this.songs = bus(music * 0.55, context.destination);
  }

  get files(): number {
    return Object.keys(this.sources).length;
  }

  async load(done: () => void): Promise<void> {
    await Promise.all(
      Object.entries(this.sources).map(async ([path, url]) => {
        try {
          const data = await (await fetch(url)).arrayBuffer();
          this.buffers.set(nameOf(path), await this.context.decodeAudioData(data));
        } catch {
          // Without this sound the match goes on.
        }
        done();
      }),
    );
    this.loop('zocalo', 0.35, this.world);
    if (this.wanted) this.music(this.wanted);
  }

  resume(): void {
    void this.context.resume();
  }

  pause(): void {
    void this.context.suspend();
  }

  listen(camera: THREE.Camera): void {
    camera.getWorldPosition(this.ear);
    const front = camera.getWorldDirection(new THREE.Vector3());
    const { listener } = this.context;
    if (listener.positionX) {
      listener.positionX.value = this.ear.x;
      listener.positionY.value = this.ear.y;
      listener.positionZ.value = this.ear.z;
      listener.forwardX.value = front.x;
      listener.forwardY.value = front.y;
      listener.forwardZ.value = front.z;
    } else {
      // Firefox still uses the older methods.
      listener.setPosition(this.ear.x, this.ear.y, this.ear.z);
      listener.setOrientation(front.x, front.y, front.z, 0, 1, 0);
    }
  }

  // Sounds the same in both ears: interface and notices.
  play(name: string, volume = 1, delay = 0): AudioBufferSourceNode | null {
    return this.start(name, volume, this.flat, delay);
  }

  at(name: string, [x, y, z]: readonly [number, number, number], volume = 1, reach = 40, delay = 0): AudioBufferSourceNode | null {
    if (Math.hypot(x - this.ear.x, y - this.ear.y, z - this.ear.z) > reach) return null;
    const panner = this.panner(x, y, z, reach);
    const source = this.start(name, volume, panner, delay);
    source?.addEventListener('ended', () => panner.disconnect());
    return source;
  }

  shot(weapon: WeaponName, place: readonly [number, number, number], own: boolean): void {
    const volume = weapon === 'colibri' ? 0.4 : 0.75;
    if (own) this.start(weapon, volume, this.world);
    else this.at(weapon, place, volume * 1.2, SHOTS_HEARD);
  }

  hurt(victim: Fighter): void {
    const now = this.context.currentTime;
    if (now - (this.lastHurt.get(victim) ?? -1) < 0.45) return;
    this.lastHurt.set(victim, now);
    const { x, y, z } = victim.body;
    const kind = victim.character === 'luz' ? 'mujer' : 'hombre';
    const pick = 1 + ((Math.floor(now * 7) + victim.id) % 3);
    this.at(`dano-${kind}-${pick}`, [x, y + 1.5, z], 0.8, 35);
  }

  cough(fighter: Fighter, on: boolean): void {
    if (!on) {
      this.coughs.delete(fighter);
      return;
    }
    const now = this.context.currentTime;
    if (now < (this.coughs.get(fighter) ?? 0)) return;
    this.coughs.set(fighter, now + 2.4);
    const { x, y, z } = fighter.body;
    this.at(fighter.character === 'luz' ? 'tos-mujer' : 'tos-hombre', [x, y + 1.5, z], 0.75, 30);
  }

  // A single track per reload or switch. It stops if the action is cancelled.
  handling(fighter: Fighter, sounds: readonly (readonly [name: string, delay: number])[]): void {
    this.stopHandling(fighter);
    const { x, y, z } = fighter.body;
    const list = sounds.flatMap(([name, delay]) => this.at(name, [x, y + 1.2, z], 0.7, 18, delay) ?? []);
    this.reloads.set(fighter, list);
  }

  stopHandling(fighter: Fighter): void {
    for (const source of this.reloads.get(fighter) ?? []) source.stop();
    this.reloads.delete(fighter);
  }

  walk(fighter: Fighter): void {
    const { x, y, z } = fighter.body;
    const speed = Math.hypot(fighter.velocity.x, fighter.velocity.z);
    const near = Math.hypot(x - this.ear.x, y - this.ear.y, z - this.ear.z) < STEPS_HEARD;
    const quiet = !near || !fighter.alive || !fighter.body.grounded || fighter.dodge.active || fighter.crouched || speed < 0.8;
    const kind = quiet ? null : speed > 2.6 ? 'correr' : 'pasos';
    let steps = this.steps.get(fighter);
    if (steps && steps.kind !== kind) {
      steps.source.stop();
      steps.gain.disconnect();
      this.steps.delete(fighter);
      steps = undefined;
    }
    if (!kind) return;
    if (!steps) {
      const panner = this.panner(x, y, z, STEPS_HEARD);
      const gain = this.context.createGain();
      gain.gain.value = 0.55;
      gain.connect(panner);
      const source = this.source(kind, gain);
      if (!source) return;
      source.loop = true;
      source.playbackRate.value = speed > 5.5 ? 1.12 : 1;
      source.start();
      steps = { kind, source, panner, gain };
      this.steps.set(fighter, steps);
    }
    steps.panner.positionX.value = x;
    steps.panner.positionY.value = y;
    steps.panner.positionZ.value = z;
  }

  heartbeat(on: boolean): void {
    if (on === Boolean(this.heart)) return;
    if (this.heart) {
      this.heart.source.stop(this.context.currentTime + 0.3);
      this.heart.gain.gain.linearRampToValueAtTime(0, this.context.currentTime + 0.3);
      this.heart = null;
    } else this.heart = this.loop('latido', 0.45, this.flat);
  }

  muffled(on: boolean): void {
    this.muffle.frequency.setTargetAtTime(on ? 650 : 20000, this.context.currentTime, 0.25);
  }

  music(name: Song): void {
    this.wanted = name;
    if (this.song?.name === name || !this.buffers.has(name)) return;
    const now = this.context.currentTime;
    if (this.song) {
      const { gain, source } = this.song;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.5);
      source.stop(now + 2.5);
    }
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + (LOOPED.includes(name) ? 1.5 : 0.1));
    gain.connect(this.songs);
    const source = this.source(name, gain)!;
    source.loop = LOOPED.includes(name);
    source.start();
    const song = { name, source, gain };
    this.song = song;
    if (name === 'intro') source.onended = () => this.song === song && this.wanted === 'intro' && this.music('exploracion');
  }

  private panner(x: number, y: number, z: number, reach: number): PannerNode {
    const panner = this.context.createPanner();
    panner.panningModel = 'equalpower';
    panner.distanceModel = 'linear';
    panner.refDistance = 2;
    panner.maxDistance = reach;
    panner.positionX.value = x;
    panner.positionY.value = y;
    panner.positionZ.value = z;
    panner.connect(this.world);
    return panner;
  }

  private source(name: string, to: AudioNode): AudioBufferSourceNode | null {
    const buffer = this.buffers.get(name);
    if (!buffer) return null;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(to);
    return source;
  }

  private start(name: string, volume: number, to: AudioNode, delay = 0): AudioBufferSourceNode | null {
    const gain = this.context.createGain();
    gain.gain.value = volume;
    gain.connect(to);
    const source = this.source(name, gain);
    source?.start(this.context.currentTime + delay);
    source?.addEventListener('ended', () => gain.disconnect());
    return source;
  }

  private loop(name: string, volume: number, to: AudioNode) {
    const gain = this.context.createGain();
    gain.gain.value = volume;
    gain.connect(to);
    const source = this.source(name, gain);
    if (!source) return null;
    source.loop = true;
    source.start();
    return { source, gain };
  }
}
