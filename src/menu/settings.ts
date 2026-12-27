import { LIVES, MODES, SIZES, SKILLS, STANDARD, TEAMS, WEAPONS, type CharacterName, type Difficulty, type ModeName, type Size, type TeamName, type WeaponName } from '../partida/datos';

const key = 'open-combat.settings';
const touch = matchMedia('(pointer: coarse)').matches;
const defaults = { volume: 60, effects: 80, speed: 100, quality: touch ? 'Media' : 'Alta', layout: 'WASD' };

export function readSettings() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '{}');
    return {
      volume: Number.isInteger(data.volume) && data.volume >= 0 && data.volume <= 100 ? Number(data.volume) : defaults.volume,
      effects: Number.isInteger(data.effects) && data.effects >= 0 && data.effects <= 100 ? Number(data.effects) : defaults.effects,
      speed: Number.isInteger(data.speed) && data.speed >= 10 && data.speed <= 200 ? Number(data.speed) : defaults.speed,
      quality: ['Baja', 'Media', 'Alta', 'Ultra'].includes(data.quality) ? String(data.quality) : defaults.quality,
      layout: data.layout === 'ZQSD' ? 'ZQSD' : defaults.layout,
    };
  } catch {
    return { ...defaults };
  }
}

export function saveSettings(settings: typeof defaults) {
  try {
    localStorage.setItem(key, JSON.stringify(settings));
  } catch {
    document.querySelector('#opciones small')!.textContent = 'Settings could not be saved';
  }
}

export interface Choice {
  team: TeamName;
  character: CharacterName;
  weapons: [WeaponName, WeaponName];
  difficulty: Difficulty;
  mode: ModeName;
  size: Size;
  lives: number;
  played: number;
}

const choiceKey = 'open-combat.partida';

export function readChoice(): Choice {
  const choice: Choice = { team: 'red', character: TEAMS.red.characters[0], weapons: ['colibri', 'jaguar'], difficulty: 'Normal', mode: 'combate', ...STANDARD, played: 0 };
  try {
    const data = JSON.parse(localStorage.getItem(choiceKey) ?? '{}');
    if (data.team === 'serpiente') choice.team = data.team;
    const { characters } = TEAMS[choice.team];
    choice.character = characters.includes(data.character) ? data.character : characters[0];
    if (data.difficulty in SKILLS) choice.difficulty = data.difficulty;
    const [first, second] = data.weapons ?? [];
    if (first in WEAPONS && second in WEAPONS && first !== second) choice.weapons = [first, second];
    if (data.mode in MODES) choice.mode = data.mode;
    if (SIZES.includes(data.size)) choice.size = data.size;
    if (LIVES.includes(data.lives)) choice.lives = data.lives;
    if (Number.isInteger(data.played)) choice.played = data.played;
  } catch {
    // With damaged data, the initial values are used.
  }
  return choice;
}

export function saveChoice(choice: Choice): void {
  try {
    localStorage.setItem(choiceKey, JSON.stringify(choice));
  } catch {
    // Without storage, the match uses the initial values.
  }
}
