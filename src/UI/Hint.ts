import gsap from "gsap";

const FADE = 0.3;
const HOLD = 2.2;

// A short line near the bottom of the view (#hint), e.g. "the key is missing". A gsap
// timeline, so it freezes with the exit overlay like the other banners
export default class Hint {
  private element: HTMLElement;
  private timeline: gsap.core.Timeline | null = null;

  constructor() {
    const element = document.getElementById("hint");
    if (!element) throw new Error('Element "#hint" not found');

    this.element = element;
  }

  public show(text: string): void {
    this.timeline?.kill();
    this.element.textContent = text;
    this.timeline = gsap
      .timeline()
      .to(this.element, { opacity: 1, duration: FADE })
      .to(this.element, { opacity: 0, duration: FADE }, `+=${HOLD}`);
  }

  public hide(): void {
    this.timeline?.kill();
    this.timeline = null;
    gsap.set(this.element, { opacity: 0 });
  }

  public destroy(): void {
    this.timeline?.kill();
  }
}
