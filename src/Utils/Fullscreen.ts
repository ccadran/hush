// KeyF and the digits are taken by the game's inputs: G toggles the full screen.
// KeyboardEvent.code is the physical key, like the input layer.
const TOGGLE_CODE = "KeyG";

export default class Fullscreen {
  constructor() {
    window.addEventListener("keydown", this.onKeyDown);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.code !== TOGGLE_CODE || event.repeat) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, textarea, [contenteditable]")) return;

    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen().catch(() => {});
    }
  };

  public destroy(): void {
    window.removeEventListener("keydown", this.onKeyDown);
  }
}
