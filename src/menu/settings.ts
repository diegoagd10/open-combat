import { SKILLS, WEAPONS, type Difficulty, type TeamName, type WeaponName } from '../partida/datos';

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
      quality: ['Baja', 'Media', 'Alta'].includes(data.quality) ? String(data.quality) : defaults.quality,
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
    document.querySelector('#opciones small')!.textContent = 'No se pudieron guardar los ajustes';
  }
}

// Marca que en esta pestaña ya se pasó por la entrada.
export const VISITED = 'open-combat-entrada';

export interface Choice {
  team: TeamName;
  weapons: [WeaponName, WeaponName];
  difficulty: Difficulty;
  played: number;
}

const choiceKey = 'open-combat.partida';

export function readChoice(): Choice {
  const choice: Choice = { team: 'red', weapons: ['colibri', 'jaguar'], difficulty: 'Normal', played: 0 };
  try {
    const data = JSON.parse(localStorage.getItem(choiceKey) ?? '{}');
    if (data.team === 'serpiente') choice.team = data.team;
    if (data.difficulty in SKILLS) choice.difficulty = data.difficulty;
    const [first, second] = data.weapons ?? [];
    if (first in WEAPONS && second in WEAPONS && first !== second) choice.weapons = [first, second];
    if (Number.isInteger(data.played)) choice.played = data.played;
  } catch {
    // Con datos dañados se usan los valores iniciales.
  }
  return choice;
}

export function saveChoice(choice: Choice): void {
  try {
    localStorage.setItem(choiceKey, JSON.stringify(choice));
  } catch {
    // Sin almacenamiento, la partida usa los valores iniciales.
  }
}
