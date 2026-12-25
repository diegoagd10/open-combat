// The menu opens the match and free roam in a frame, so the address never changes.
// Removing the frame stops their sound and frees their memory.
export const LEAVE = 'open-combat.leave';

// Runs inside the frame. Opened on their own, these pages keep their normal link to the menu.
export function connectToMenu(renderer: { forceContextLoss(): void }): void {
  if (window.parent === window) return;
  document.querySelector('a[href="./#principal"]')!.addEventListener('click', (event) => {
    event.preventDefault();
    window.parent.postMessage(LEAVE, location.origin);
  });
  // Browsers can take a while to release the graphics memory of a closed page.
  // A page kept for the back button (persisted) still needs its graphics.
  window.addEventListener('pagehide', ({ persisted }) => {
    if (!persisted) renderer.forceContextLoss();
  });
}
