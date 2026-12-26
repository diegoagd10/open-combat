// Control crouches while it is held, so W is pressed with it all the time, and Ctrl+W closes the tab.
// Only a full screen page that locks the keyboard receives those keys. Chrome, Edge and Opera allow it.
// In other browsers the game asks before closing (see Controls).
interface Keyboard {
  lock(): Promise<void>;
  unlock(): void;
}

// The menu opens the game in a frame, and only the outer page may lock the keyboard.
const page = window.parent;
const { keyboard } = page.navigator as Navigator & { keyboard?: Keyboard };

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
