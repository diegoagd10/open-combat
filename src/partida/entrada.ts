import { controlCrouches, watchPage } from '../fullscreen';
import type { readSettings } from '../menu/settings';
import { still, type Fighter, type Intent } from './combatiente';

const LOOK_SPEED = 0.0023;
// Steps of 1/60 s.
const TOGETHER = 4;
const RIGHT = ['KeyD', 'ArrowRight'];

export interface Sight {
  yaw: number;
  pitch: number;
}

// Keyboard and mouse. The match only receives what the player wants to do in each step.
export class Controls {
  yaw = 0;
  pitch = 0;
  zoom = 1;
  // The click of the last step read, if there was one.
  clicked: Sight | null = null;
  plan = false;
  onPause: () => void = () => undefined;
  onRelease: () => void = () => undefined;
  private active = false;
  private asking = false;
  private crouch = false;
  private jump = 0;
  private reload = false;
  private toss = false;
  private swap: 0 | 1 | 'next' | null = null;
  private change = 0;
  // Where the mouse pointed when the button went down, until a step reads it.
  private click: Sight | null = null;
  private readonly keys = new Set<string>();
  private readonly buttons = new Set<number>();
  private readonly left: string[];
  private readonly forward: string[];
  private readonly speed: number;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    settings: ReturnType<typeof readSettings>,
  ) {
    this.speed = (LOOK_SPEED * settings.speed) / 100;
    this.forward = [`Key${settings.layout[0]}`, 'ArrowUp'];
    this.left = [`Key${settings.layout[1]}`, 'ArrowLeft'];
    window.addEventListener('keydown', (event) => this.press(event));
    window.addEventListener('keyup', ({ code }) => this.keys.delete(code));
    window.addEventListener('blur', () => this.release());
    window.addEventListener('contextmenu', (event) => this.active && event.preventDefault());
    window.addEventListener('mousedown', ({ button }) => {
      if (!this.active) return;
      if (document.pointerLockElement !== canvas) this.capture();
      this.buttons.add(button);
      if (button === 0) this.click ??= { yaw: this.yaw, pitch: this.pitch };
      if (button !== 1) this.change = button === 0 ? 1 : -1;
    });
    window.addEventListener('mouseup', ({ button }) => this.buttons.delete(button));
    window.addEventListener('wheel', (event) => {
      if (!this.active) return;
      this.swap = 'next';
      // With Control held to crouch, the wheel would zoom the page.
      if (event.ctrlKey) event.preventDefault();
    }, { passive: false });
    window.addEventListener('mousemove', ({ movementX, movementY }) => {
      // Mouse movement before the capture is not for looking around.
      if (!this.active || this.asking) return;
      const speed = this.speed * this.zoom;
      this.yaw -= movementX * speed;
      this.pitch = Math.min(1.4, Math.max(-1.4, this.pitch - movementY * speed));
    });
    // While the mouse is captured, the browser consumes Esc and releases the pointer.
    document.addEventListener('pointerlockchange', () => {
      this.asking = false;
      // This event can arrive a frame late, when Esc has already released the mouse or paused.
      if (document.pointerLockElement !== canvas) {
        if (this.active) this.onPause();
      } else if (!this.active) document.exitPointerLock();
    });
    watchPage(() => this.active, () => this.onPause());
    document.addEventListener('pointerlockerror', () => (this.asking = false));
  }

  get score(): boolean {
    return this.active && this.keys.has('Tab');
  }

  face(yaw: number): void {
    this.yaw = yaw;
    this.pitch = -0.05;
    this.release();
  }

  start(): void {
    this.release();
    this.active = true;
    this.capture();
  }

  // If the browser denies the capture, the mouse still moves the view and the next click asks for it again.
  private capture(): void {
    if (this.asking) return;
    this.asking = true;
    void Promise.resolve(this.canvas.requestPointerLock()).catch(() => (this.asking = false));
  }

  stop(): void {
    this.active = this.asking = false;
    this.release();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  release(): void {
    this.keys.clear();
    this.buttons.clear();
    this.crouch = this.reload = this.toss = false;
    this.click = this.clicked = null;
    this.jump = 0;
    this.swap = null;
    this.change = 0;
    this.onRelease();
  }

  // What is asked for in this step. Single presses are used up when they are read.
  read(player: Fighter): Intent {
    const intent = still();
    const down = (codes: string[]) => (codes.some((code) => this.keys.has(code)) ? 1 : 0);
    intent.forward = down(this.forward) - down(['KeyS', 'ArrowDown']);
    intent.right = down(RIGHT) - down(this.left);
    intent.sprint = down(['ShiftLeft', 'ShiftRight']) === 1;
    // Control crouches while it is held, where that cannot close the game. C stays until it is pressed again, or until you jump or sprint.
    const held = controlCrouches && down(['ControlLeft', 'ControlRight']) === 1;
    if (held) intent.sprint = false;
    // Space alone waits a moment for A or D, because nobody presses both keys at exactly the same time.
    const jumping = this.jump > 0 && (intent.forward !== 0 || intent.right !== 0 || --this.jump === 0);
    if (jumping || (intent.sprint && intent.forward > 0)) {
      // Jumping or sprinting also makes you stand up.
      intent.jump = jumping && !player.crouched;
      this.crouch = false;
    }
    intent.crouch = held || this.crouch;
    intent.aim = this.buttons.has(2);
    intent.fire = this.buttons.has(0) || this.click !== null;
    intent.reload = this.reload;
    intent.grenade = this.toss || this.keys.has('KeyG');
    // Jumping to one side dodges. Going forward as well, it is a normal jump.
    if (jumping && intent.right !== 0 && intent.forward <= 0) intent.dodge = intent.right > 0 ? 1 : -1;
    if (this.swap !== null) intent.swap = this.swap === 'next' || this.swap !== player.slot;
    if (jumping) this.jump = 0;
    this.reload = this.toss = false;
    this.clicked = this.click;
    this.click = null;
    this.swap = null;
    this.change = 0;
    return intent;
  }

  // While waiting, a click switches to another teammate.
  readSwitch(): number {
    const { change } = this;
    this.change = 0;
    return change;
  }

  private press(event: KeyboardEvent): void {
    if (!this.active) return;
    const { code } = event;
    if (event.ctrlKey || code === 'Space' || code === 'Tab' || code.startsWith('Arrow')) event.preventDefault();
    if (event.repeat) return;
    if (code === 'Escape') {
      if (document.pointerLockElement) document.exitPointerLock();
      else this.onPause();
      return;
    }
    this.keys.add(code);
    if (code === 'Space') this.jump = TOGETHER;
    if (code === 'KeyC') this.crouch = !this.crouch;
    if (code === 'KeyR') this.reload = true;
    if (code === 'KeyG') this.toss = true;
    if (code === 'KeyM') this.plan = !this.plan;
    if (code === 'Digit1') this.swap = 0;
    if (code === 'Digit2') this.swap = 1;
  }
}
