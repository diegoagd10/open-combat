import type { Point } from './solidos';

export type WeaponName = 'colibri' | 'jaguar' | 'garza';
export type TeamName = 'red' | 'serpiente';
export type CharacterName = 'luz' | 'capitan' | 'cuervo' | 'patron' | 'compa' | 'comandante';
export type Voice = 'mujer' | 'hombre' | 'militar' | 'operador' | 'barrio' | 'policia';
export type Difficulty = 'Fácil' | 'Normal' | 'Difícil';

type Falloff = readonly (readonly [distance: number, damage: number])[];

export interface Weapon {
  label: string;
  automatic: boolean;
  wait: number;
  magazine: number;
  reload: number;
  loadedAt: number;
  aimTime: number;
  pellets: number;
  body: Falloff;
  head: Falloff;
  // Full width of the cone of fire, in degrees.
  spread: { hip: number; aim: number; crouch: number };
  recoil: { up: number; side: number; recover: number };
  // With a telescopic sight, the view goes to `lens` degrees once the weapon is up.
  scope: { lens: number } | null;
  range: readonly [best: number, longest: number];
  // The body holds a heavy weapon in another way.
  load: 'light' | 'heavy';
  // How the bots use it. Chase and retreat are shares of the best distance. Closer than `least` metres they would rather switch.
  bots: { chase: number; retreat: number; least: number; pause: number };
}

export const WEAPONS: Record<WeaponName, Weapon> = {
  colibri: {
    label: 'Colibrí',
    automatic: true,
    wait: 0.1,
    magazine: 40,
    reload: 2.8,
    loadedAt: 1.7,
    aimTime: 0.3,
    pellets: 1,
    body: [[15, 20], [35, 12]],
    head: [[15, 30], [35, 18]],
    spread: { hip: 3, aim: 0.8, crouch: 0.6 },
    recoil: { up: 0.45, side: 1.2, recover: 0.3 },
    scope: null,
    range: [18, 45],
    load: 'light',
    bots: { chase: Infinity, retreat: 0.5, least: 0, pause: 0.15 },
  },
  jaguar: {
    label: 'Jaguar',
    automatic: false,
    wait: 1,
    magazine: 6,
    reload: 3,
    loadedAt: 2,
    aimTime: 0.35,
    pellets: 9,
    body: [[6, 13], [10, 10], [18, 4]],
    head: [[6, 13], [10, 10], [18, 4]],
    spread: { hip: 5, aim: 3, crouch: 2.5 },
    recoil: { up: 3, side: 0.5, recover: 0.45 },
    scope: null,
    range: [7, 16],
    load: 'heavy',
    bots: { chase: 1.6, retreat: 0, least: 0, pause: 0.15 },
  },
  garza: {
    label: 'Garza',
    automatic: false,
    wait: 1.9,
    magazine: 5,
    reload: 3.4,
    loadedAt: 2.4,
    aimTime: 0.45,
    pellets: 1,
    body: [[0, 85]],
    head: [[0, 170]],
    spread: { hip: 6, aim: 0, crouch: 0 },
    recoil: { up: 2.8, side: 0.3, recover: 0.6 },
    scope: { lens: 20 },
    range: [38, 60],
    load: 'heavy',
    bots: { chase: Infinity, retreat: 0.5, least: 15, pause: 0.45 },
  },
};

export const SWAP = { duration: 2.1, change: 0.6, ready: 1.5 };

export const PINATA = { label: 'Piñata', fuse: 3, color: 0xff2f8e };

export const THROW = {
  perLife: 2,
  speed: 16,
  lift: 13,
  gravity: 14,
  bounce: 0.42,
  grip: 0.72,
  radius: 0.08,
  grab: 0.2,
  hold: 0.47,
  release: 0.62,
  duration: 1.18,
};
export const BLAST = { lethal: 1.5, reach: 5.5, strongest: 85, weakest: 12, stun: 0.8, reaction: 1.2, push: 4.5, lift: 3.6, heard: 60 };

export const SIZES = [1, 2, 4, 8] as const;
export type Size = (typeof SIZES)[number];
export const LIVES = [1, 2, 3, 4, 5] as const;
export const STANDARD: { size: Size; lives: number } = { size: 4, lives: 2 };

export const MODES = {
  combate: { label: 'Team combat', brief: 'The surviving team wins.', cry: 'Fight!' },
  bandera: { label: 'Capture the flag', brief: 'Take the rival flag to your base and hold it there for two minutes. If yours is away, bring it home first.', cry: 'Take their flag!' },
  punto: { label: 'Hotspot', brief: 'Hold the zone alone to score. It moves every minute.', cry: 'Take the zone!' },
} as const;
export type ModeName = keyof typeof MODES;

export const CAPTURE = {
  hold: 120,
  limit: 600,
  lost: 30,
  respawnWait: 12,
  touch: 1.6,
  warn: 5,
  plantReach: 2.2,
  trophy: 2.4,
  rush: 22,
  near: 3,
  far: 14,
  sight: 22,
  shift: 7,
};

export const HOTSPOT = {
  goal: 120,
  limit: 600,
  stay: 60,
  preview: 10,
  radius: 6,
  sight: 40,
  respawnWait: 8,
  near: 0.5,
  far: 4.5,
  shift: 6,
};

export const RULES = {
  health: 100,
  recoveryWait: 30,
  recoverySpeed: 25,
  respawnWait: 30,
  protection: 2,
  countdown: 3,
  bodyStays: 10,
  lowHealth: 30,
  lastStandNotice: 15,
};

export const SPEEDS = { jog: 4.3, sprint: 7.5, aimForward: 1.7, aimSide: 1.2, crouch: 1, busy: 1.7, laden: 7 };
export const CROUCH_DROP = 0.35;

// Camera over the shoulder, in metres. `lens` is the vertical field of view, in degrees.
export const VIEW = {
  height: 1.62,
  walk: { distance: 1.75, shoulder: 0.5, lens: 60 },
  sprint: { distance: 2.1, shoulder: 0.5, lens: 64 },
  aim: { distance: 1.15, shoulder: 0.42, lens: 45 },
  watch: { distance: 2.6, shoulder: 0.5, lens: 60 },
  fall: { distance: 3.4, shoulder: 0, lens: 60 },
};

export const HITBOX = { head: 0.14, body: 0.28 };

// `moves` says whose animations it uses, and `walk` how many seconds a cycle of their walk lasts.
export const CHARACTERS: Record<CharacterName, { label: string; height: number; voice: Voice; moves: CharacterName; walk: number }> = {
  luz: { label: 'Luz', height: 1.73, voice: 'mujer', moves: 'luz', walk: 14 / 15 },
  capitan: { label: 'Capitán MMGA', height: 1.8, voice: 'militar', moves: 'patron', walk: 0.9 },
  cuervo: { label: 'Cuervo', height: 1.8, voice: 'operador', moves: 'patron', walk: 0.9 },
  patron: { label: 'El Patrón', height: 1.8, voice: 'hombre', moves: 'patron', walk: 0.9 },
  compa: { label: 'El Compa', height: 1.8, voice: 'barrio', moves: 'patron', walk: 0.9 },
  comandante: { label: 'El Comandante', height: 1.8, voice: 'policia', moves: 'patron', walk: 0.9 },
};

export const TEAMS: Record<TeamName, { label: string; characters: readonly CharacterName[]; color: number; names: readonly string[] }> = {
  red: { label: 'The Grid', characters: ['luz', 'capitan', 'cuervo'], color: 0x51ffea, names: ['Centella', 'Farol', 'Brasa', 'Destello', 'Chispa', 'Lucero', 'Fulgor', 'Candela'] },
  serpiente: { label: 'The Serpent', characters: ['patron', 'compa', 'comandante'], color: 0xff529d, names: ['Colmillo', 'Ceniza', 'Sombra', 'Escama', 'Veneno', 'Cascabel', 'Obsidiana', 'Ponzoña'] },
};

// A team of four carries at least one of each weapon, and larger teams repeat the list. The player chooses the first pair.
export const LOADOUTS: readonly (readonly [WeaponName, WeaponName])[] = [
  ['colibri', 'jaguar'],
  ['colibri', 'jaguar'],
  ['garza', 'colibri'],
  ['jaguar', 'colibri'],
];

export interface Skill {
  label: string;
  reaction: number;
  error: number;
  attackers: number;
}

export const SKILLS: Record<Difficulty, Skill> = {
  Fácil: { label: 'Easy', reaction: 0.8, error: 5, attackers: 1 },
  Normal: { label: 'Normal', reaction: 0.5, error: 3, attackers: 2 },
  Difícil: { label: 'Hard', reaction: 0.3, error: 1.5, attackers: Infinity },
};

export const SENSES = { sight: 60, angle: 120, shots: 40, sprint: 15 };

type Spot = readonly [x: number, z: number];

export const STARTS: readonly [north: readonly Spot[], south: readonly Spot[]] = [
  [[96, 44], [92, 44], [99, 44], [104, 44], [92, 40], [96, 40], [100, 40], [104, 40]],
  [[95, 163], [92, 164], [98, 163], [101, 163], [93.5, 159], [96.5, 159], [99.5, 159], [102.5, 159]],
];

export const BASES: readonly [north: Spot, south: Spot] = [[95, 42], [95, 161]];

export const LANES: readonly (Spot | null)[] = [null, [44, 90], [140, 90]];

export const HOTSPOTS: readonly { name: string; spot: Spot; returns: readonly [north: readonly Spot[], south: readonly Spot[]] }[] = [
  { name: 'Flagpole', spot: [82, 98], returns: [[[42, 65], [60, 42], [142, 65]], [[120, 135], [44, 154], [139, 150]]] },
  { name: 'Palacio', spot: [158, 100], returns: [[[142, 65], [171, 63], [128, 42]], [[120, 135], [139, 150], [171, 137]]] },
  { name: 'Ofrenda', spot: [119, 102], returns: [[[142, 65], [128, 42], [171, 63]], [[139, 150], [71, 135], [171, 137]]] },
  { name: 'West street', spot: [46, 98], returns: [[[60, 42], [42, 65], [44, 18]], [[44, 154], [71, 135], [120, 135]]] },
  { name: 'Portales', spot: [20, 97], returns: [[[60, 42], [42, 65], [44, 18]], [[44, 154], [71, 135], [120, 135]]] },
];

export const RETURNS: readonly Spot[] = [
  [44, 18], [60, 42], [128, 42], [144, 20], [167, 16],
  [42, 65], [33, 88], [44, 108], [44, 154],
  [71, 135], [120, 135], [139, 150],
  [142, 65], [142, 110], [171, 63], [171, 137],
];
export const RETURN_DISTANCE = 30;

// Zones that the bots patrol, on both floors.
export const PATROL: readonly Point[] = [
  [89, 0.15, 30], [70, 4.15, 24], [108, 4.15, 24], [96, 0.15, 43], [58, 0.15, 20], [122, 0.15, 30], [18, 0.15, 20], [20, 4.15, 32],
  [33, 0.15, 65], [33, 0.15, 111], [20, 4.15, 70], [20, 4.15, 104], [44, 0, 90], [18, 0.15, 146], [58, 4.15, 158], [70, 0.15, 149],
  [96, 0, 150], [118, 0.15, 151], [118, 4.15, 149], [140, 0, 90], [140, 0, 130], [157, 0.15, 100], [156, 4.15, 100], [177, 0.15, 88],
  [176, 0.15, 75], [157, 4.15, 60], [176, 0.15, 130], [156, 4.15, 140], [68, 0.15, 70], [93, 0.15, 80], [121, 0.15, 90], [84, 0.15, 112],
  [108, 0.15, 112], [122, 0.15, 74], [70, 0.15, 120], [92, -3.75, 95], [96, 0, 52], [140, 4.15, 16],
];
