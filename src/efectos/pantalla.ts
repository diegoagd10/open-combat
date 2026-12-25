import './pantalla.css';

export type Hit = 'body' | 'head' | 'down';

const RISE = 0.1;
const FADE = 0.8;
const LOW_HEALTH = 30;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function ring(kind: string): HTMLElement {
  const element = document.createElement('div');
  element.className = `ring ${kind}`;
  return element;
}

export class DamageRing {
  private readonly whole = ring('whole');
  private readonly low = ring('low');
  private readonly sides = Array.from({ length: 4 }, () => ring('side'));
  private next = 0;

  constructor(root: HTMLElement) {
    root.append(this.low, this.whole, ...this.sides);
  }

  hit(angle: number, damage: number): void {
    const strength = Math.min(1, 0.55 + damage / 90);
    const side = this.sides[this.next++ % this.sides.length];
    side.style.setProperty('--x', `${50 + 50 * Math.sin(angle)}%`);
    side.style.setProperty('--y', `${50 - 50 * Math.cos(angle)}%`);
    this.flash(side, strength);
    this.flash(this.whole, strength * 0.6);
  }

  setHealth(health: number): void {
    this.low.classList.toggle('on', health < LOW_HEALTH);
  }

  private flash(element: HTMLElement, strength: number): void {
    const from = Number(getComputedStyle(element).opacity);
    const total = RISE + FADE;
    element.getAnimations().forEach((animation) => animation.cancel());
    element.animate(
      [
        { opacity: from, easing: 'ease-out' },
        { opacity: strength, offset: RISE / total, easing: 'ease-in-out' },
        { opacity: 0 },
      ],
      { duration: total * 1000 },
    );
  }
}

export class Aim {
  private readonly cross: SVGSVGElement;
  private readonly mark: SVGSVGElement;

  constructor(private readonly root: HTMLElement) {
    root.innerHTML = `
      <svg class="cross" viewBox="-28 -28 56 56"><path d="M0-7v-8M0 7v8M-7 0h-8M7 0h8M0 0h.01"/></svg>
      <svg class="mark" viewBox="-28 -28 56 56"><path d="M-7-7l-9-9M7-7l9-9M-7 7l-9 9M7 7l9 9"/></svg>`;
    [this.cross, this.mark] = root.querySelectorAll('svg') as unknown as [SVGSVGElement, SVGSVGElement];
  }

  move(x: number, y: number): void {
    this.root.style.transform = `translate(${x}px, ${y}px)`;
  }

  kick(amount: number): void {
    if (!calm.matches) this.cross.animate([{ transform: `scale(${1 + amount})` }, { transform: 'scale(1)' }], 160);
  }

  hit(kind: Hit): void {
    this.mark.setAttribute('class', `mark ${kind}`);
    this.mark.getAnimations().forEach((animation) => animation.cancel());
    const grow = calm.matches ? 1 : kind === 'down' ? 1.7 : 1.35;
    this.mark.animate(
      [
        { opacity: 1, transform: `scale(${grow})` },
        { opacity: 1, transform: 'scale(1)', offset: 0.35 },
        { opacity: 0, transform: 'scale(1)' },
      ],
      { duration: kind === 'down' ? 520 : 260, easing: 'ease-out' },
    );
  }
}
