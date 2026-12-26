// While Control crouches, Ctrl+W would close the tab. Only a full screen page that locks the keyboard receives those keys.
// Chrome, Edge and Opera allow it. Firefox and Safari do not.
interface Keyboard {
  lock(codes?: string[]): Promise<void>;
  unlock(): void;
}

// The game runs in a frame of the menu, and only the outer page may lock the keyboard.
function outer(): Window | null {
  try {
    void window.parent.document;
    return window.parent;
  } catch {
    return null;
  }
}

const page = outer();
const keyboard = (page?.navigator as (Navigator & { keyboard?: Keyboard }) | undefined)?.keyboard;

// Inside a page of another site there is no way to protect the keys, nor to ask before closing.
export const keysAre: 'safe' | 'asked' | 'open' = page === null ? 'open' : keyboard ? 'safe' : 'asked';

// Call it from a click or a key. Returns whether Ctrl+W is safe.
export async function holdKeys(): Promise<boolean> {
  if (!page || !keyboard) return false;
  try {
    const locked = keyboard.lock();
    locked.catch(() => undefined);
    if (!page.document.fullscreenElement) await page.document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await locked;
    return true;
  } catch {
    return false;
  }
}

export function freeKeys(): void {
  keyboard?.unlock();
  if (page?.document.fullscreenElement) void page.document.exitFullscreen();
}
