// Control crouches while it is held, so W is pressed with it all the time, and Ctrl+W closes the tab.
// Only a full screen page that locks the keyboard receives those keys. Chrome, Edge and Opera allow it.
// In other browsers the game asks before closing (see watchPage), but Firefox closes anyway while W stays pressed.
// So there only C crouches, except on a Mac, where the shortcut is Cmd+W.
interface Keyboard {
  lock(): Promise<void>;
  unlock(): void;
}

// The menu opens the game in a frame, and only the outer page may lock the keyboard.
// Inside a frame of another site, the parent is out of reach.
const page = reachable(window.parent) ? window.parent : window;
const { keyboard } = page.navigator as Navigator & { keyboard?: Keyboard };

export const controlCrouches = Boolean(keyboard) || navigator.platform.startsWith('Mac');
if (!controlCrouches) for (const help of document.querySelectorAll('[data-control]')) help.remove();

function reachable(other: Window): boolean {
  try {
    return Boolean(other.document);
  } catch {
    return false;
  }
}

// While someone plays, ask before closing the page and pause when it stops filling the screen.
// WebKit needs both on the outer page: it does not ask for a frame, and its first Esc only leaves the full screen.
export function watchPage(playing: () => boolean, pause: () => void): void {
  const game = new AbortController();
  const { signal } = game;
  page.addEventListener('beforeunload', (event) => playing() && event.preventDefault(), { signal });
  page.document.addEventListener('fullscreenchange', () => {
    if (!page.document.fullscreenElement && playing()) pause();
  }, { signal });
  // The outer page outlives the game. A page kept for the back button (persisted) still needs them.
  window.addEventListener('pagehide', ({ persisted }) => {
    if (!persisted) game.abort();
  });
}

// Call it from a click or a key.
export function enterFullscreen(): void {
  keyboard?.lock().catch(() => undefined);
  const { documentElement, fullscreenElement } = page.document;
  if (!fullscreenElement) void documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => undefined);
}

export function leaveFullscreen(): void {
  keyboard?.unlock();
  if (page.document.fullscreenElement) void page.document.exitFullscreen().catch(() => undefined);
}
