import type { Box } from '../geometry';
import { MAP_SIZE } from '../zocalo';
import type { Fighter } from './combatiente';
import { TEAMS } from './datos';

const SCALE = 5;

// Plano visto desde arriba. Solo muestra a tu equipo.
export class Plan {
  private readonly canvas = document.querySelector<HTMLCanvasElement>('#plan')!;
  private readonly paint: CanvasRenderingContext2D;
  private readonly base: HTMLCanvasElement;

  constructor(boxes: readonly Box[]) {
    this.canvas.width = MAP_SIZE.width * SCALE;
    this.canvas.height = MAP_SIZE.depth * SCALE;
    this.paint = this.canvas.getContext('2d')!;
    this.base = this.canvas.cloneNode() as HTMLCanvasElement;
    const paint = this.base.getContext('2d')!;
    const draw = (color: string, wanted: (low: number, high: number) => boolean) => {
      paint.fillStyle = color;
      for (const box of boxes) {
        const low = box.y - box.height / 2;
        const high = box.y + box.height / 2;
        if (!wanted(low, high)) continue;
        paint.save();
        paint.translate(box.x * SCALE, box.z * SCALE);
        paint.rotate(-box.yaw);
        paint.fillRect((-box.width / 2) * SCALE, (-box.depth / 2) * SCALE, box.width * SCALE, box.depth * SCALE);
        paint.restore();
      }
    };
    draw('#1c2a42', (low, high) => high > 0.1 && high < 0.3 && low > -0.5);
    draw('#30456b', (low, high) => low > 3.5 && low < 4 && high > 4);
    draw('#8fa3c4', (low, high) => low < 1.5 && low > -1 && high > 0.9);
  }

  get open(): boolean {
    return !this.canvas.hidden;
  }

  set open(open: boolean) {
    this.canvas.hidden = !open;
  }

  update(player: Fighter, team: readonly Fighter[]): void {
    if (!this.open) return;
    const { paint } = this;
    paint.drawImage(this.base, 0, 0);
    for (const fighter of team) {
      if (!fighter.alive) continue;
      paint.save();
      paint.translate(fighter.body.x * SCALE, fighter.body.z * SCALE);
      paint.rotate(-fighter.look.yaw);
      paint.fillStyle = fighter === player ? '#ffffff' : `#${TEAMS[fighter.team].color.toString(16).padStart(6, '0')}`;
      paint.beginPath();
      paint.moveTo(0, -15);
      paint.lineTo(10, 11);
      paint.lineTo(0, 5);
      paint.lineTo(-10, 11);
      paint.fill();
      paint.restore();
      if (fighter === player) continue;
      paint.font = 'bold 18px system-ui';
      paint.fillText(fighter.name, fighter.body.x * SCALE + 14, fighter.body.z * SCALE + 6);
    }
  }
}
