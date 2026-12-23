// The key (or keys) to press, bottom left (#key-prompt in index.html), until the action is done
export default class KeyPrompt {
  private element: HTMLElement;
  private caps: HTMLElement;
  private label: HTMLElement;

  constructor() {
    const element = document.getElementById("key-prompt");
    const caps = element?.querySelector<HTMLElement>(".key-prompt__caps");
    const label = element?.querySelector<HTMLElement>(".key-prompt__label");
    if (!element || !caps || !label) {
      throw new Error('Element "#key-prompt" or one of its parts not found');
    }

    this.element = element;
    this.caps = caps;
    this.label = label;
  }

  public show(keys: readonly string[], label: string): void {
    this.caps.replaceChildren(
      ...keys.map((key) => {
        const cap = document.createElement("span");
        cap.className = "key-prompt__cap";
        cap.textContent = key;
        return cap;
      })
    );
    this.label.textContent = label;
    this.element.classList.add("is-visible");
  }

  public hide(): void {
    this.element.classList.remove("is-visible");
  }
}
