import gsap from "gsap";
import type AudioManager from "../Audio/AudioManager";
import Experience from "../Experience/Experience";
import NoiseDissolve from "./NoiseDissolve";

const APPEAR = 0.8;
const HOLD = 3;
const DISAPPEAR = 1;
const SWAP_OUT = 0.5;

// "New objective" banner, top centre (#objective in index.html). Its content appears and
// disappears through blobs of noise, each time with a whoosh, while the halo behind it fades.
// A gsap timeline rather than CSS so it freezes with the rest of the game while the exit
// overlay is open
export default class ObjectiveBanner {
  private audio: AudioManager;
  private element: HTMLElement;
  private halo: HTMLElement;
  private dissolve: NoiseDissolve;
  private label: HTMLElement;
  private text: HTMLElement;
  private defaultLabel: string;
  private defaultText: string;
  private shown = false;
  private timeline: gsap.core.Timeline | null = null;

  constructor() {
    this.audio = new Experience().audio;
    const element = document.getElementById("objective");
    const halo = element?.querySelector<HTMLElement>(".objective__halo");
    const content = element?.querySelector<HTMLElement>(".objective__content");
    if (!element || !halo || !content) {
      throw new Error('Element "#objective" or one of its parts not found');
    }

    const label = element.querySelector<HTMLElement>(".objective__label");
    const text = element.querySelector<HTMLElement>(".objective__text");
    if (!label || !text) throw new Error("Objective texts not found");

    this.label = label;
    this.text = text;
    this.defaultLabel = label.textContent ?? "";
    this.defaultText = text.textContent ?? "";
    this.element = element;
    this.halo = halo;
    this.dissolve = new NoiseDissolve(content);
    gsap.set(this.element, { autoAlpha: 0 });
  }

  // The objective, once: it comes, holds, then goes
  public show(): void {
    this.present(this.defaultLabel, this.defaultText, true);
  }

  // A line that stays until the next one (the tutorial's steps), in the same banner
  public showStep(label: string, text: string): void {
    this.present(label, text, false);
  }

  // Whatever is on screen goes first (only its content: the halo stays), then the new text comes
  private present(label: string, text: string, autoHide: boolean): void {
    const swapping = this.shown;
    this.timeline?.kill();
    this.shown = true;
    const timeline = gsap.timeline();
    if (swapping) {
      timeline.add(this.dissolve.to(0, SWAP_OUT));
    } else {
      this.dissolve.hide();
      gsap.set(this.halo, { opacity: 0 });
      gsap.set(this.element, { autoAlpha: 1 });
    }

    timeline
      .call(() => {
        this.setTexts(label, text);
        this.audio.play("coverWhoosh");
      })
      .add(this.dissolve.to(1, APPEAR))
      .to(this.halo, { opacity: 1, duration: APPEAR, ease: "none" }, "<");
    if (autoHide) {
      timeline
        .add(this.dissolve.to(0, DISAPPEAR), `+=${HOLD}`)
        .call(() => this.audio.play("coverWhoosh"), undefined, "<")
        .to(this.halo, { opacity: 0, duration: DISAPPEAR, ease: "none" }, "<")
        .call(() => this.hide());
    }

    this.timeline = timeline;
  }

  private setTexts(label: string, text: string): void {
    this.label.textContent = label;
    this.text.textContent = text;
  }

  public hide(): void {
    this.timeline?.kill();
    this.timeline = null;
    this.shown = false;
    this.setTexts(this.defaultLabel, this.defaultText);
    this.dissolve.show();
    gsap.set(this.element, { autoAlpha: 0 });
  }

  public destroy(): void {
    this.timeline?.kill();
    this.dissolve.destroy();
  }
}
