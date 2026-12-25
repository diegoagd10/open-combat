import type { WeaponName } from '../partida/datos';
import type { FlashStyle } from './fogonazo';

export const SHOTS: Record<WeaponName, { beam: { width: number; life: number }; flash: FlashStyle; kick: number }> = {
  colibri: {
    kick: 0.25,
    beam: { width: 0.014, life: 0.07 },
    flash: { color: 0x3df5e4, size: 0.5, life: 0.055, light: 14, spikes: 6, smoke: 1 },
  },
  jaguar: {
    kick: 0.9,
    beam: { width: 0.012, life: 0.1 },
    flash: { color: 0xff3fa4, size: 1.05, life: 0.1, light: 40, spikes: 10, smoke: 7 },
  },
  garza: {
    kick: 0.7,
    beam: { width: 0.028, life: 0.28 },
    flash: { color: 0xffa52e, size: 0.85, life: 0.12, light: 30, spikes: 4, smoke: 4 },
  },
};
