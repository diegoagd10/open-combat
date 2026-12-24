const key = 'open-combat.settings';
const defaults = { volume: 60, speed: 100, quality: 'Alta', layout: 'WASD' };

export function readSettings() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '{}');
    return {
      volume: Number.isInteger(data.volume) && data.volume >= 0 && data.volume <= 100 ? Number(data.volume) : defaults.volume,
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
