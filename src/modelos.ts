import type { Part, Rect } from './geometry';

export type VehicleName = 'auto' | 'taxi' | 'camion-caja' | 'camion-lona';
export type PropName = 'bateria' | 'carrete' | 'bascula' | 'calavera' | 'calavera-cubica' | 'generador';

export interface Placement {
  name: VehicleName | PropName;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface Bulk {
  from: number;
  to: number;
  half: number;
  top: number;
}

// Colisiones medidas en cada modelo, a lo largo de su eje X y sin contar los espejos.
export const VEHICLES: Record<VehicleName, readonly Bulk[]> = {
  auto: [{ from: -1.75, to: 0.7, half: 0.87, top: 1.8 }, { from: 0.7, to: 1.75, half: 0.86, top: 1.1 }],
  taxi: [
    { from: -2, to: -1.25, half: 0.95, top: 1.17 },
    { from: -1.25, to: 0.6, half: 0.96, top: 1.67 },
    { from: 0.6, to: 2, half: 0.96, top: 1.1 },
  ],
  'camion-caja': [{ from: -3.5, to: 1.5, half: 1.4, top: 3.6 }, { from: 1.5, to: 3.5, half: 1.24, top: 2.95 }],
  'camion-lona': [{ from: -5, to: 2.9, half: 1.41, top: 3.3 }, { from: 2.9, to: 5, half: 1.3, top: 2.95 }],
};

export type BuildingName = Extract<Part, 'monte-de-piedad' | 'hotel' | 'catedral' | 'sagrario' | 'palacio-nacional' | 'ayuntamiento' | 'edificio-gemelo' | 'portales'>;

// Los modelos traen su propio piso, así que la acera se corta en estas huellas.
export const FOOTPRINTS: Record<BuildingName, readonly Rect[]> = {
  'monte-de-piedad': [[0, 0, 36, 38]],
  hotel: [[0, 138, 36, 170]],
  catedral: [[66, 0, 112, 38], [65.2, 32, 66, 39.5], [66, 38, 73.2, 39.5], [104.8, 38, 112.8, 39.5], [112, 32, 112.8, 38]],
  sagrario: [[114, 8, 130, 38]],
  'palacio-nacional': [[150, 40, 200, 160]],
  ayuntamiento: [[52, 146, 88, 170]],
  'edificio-gemelo': [[104, 146, 132, 170]],
  portales: [[0, 46, 36, 84], [0, 92, 36, 130]],
};
