import { Axis } from "axis-api";
import type { FolderApi } from "tweakpane";
import type Door from "../Interactables/Door";
import type KeyPrompt from "../../UI/KeyPrompt";
import type ObjectiveBanner from "../../UI/ObjectiveBanner";
import type World from "../World/World";

const STORAGE_KEY = "hush.tutorialDone";
const KEY_ID = "bedroom";
const LABEL = "Tutorial";
// A sense counts as covered once it has been for this long without a break
const COVER_TIME = 0.5;

type SenseName = "ears" | "eyes" | "mouth";

type Step = {
  text: string;
  keys: readonly string[];
  action: string;
  // Waits for a grab, a use on the door, or a sense covered for COVER_TIME
  sense?: SenseName;
};

const STEPS: readonly Step[] = [
  { text: "Grab the key on the desk", keys: ["E"], action: "Grab" },
  { text: "Use the key on the door", keys: ["F"], action: "Use" },
  { text: "Cover your ears", keys: ["1"], action: "Hold", sense: "ears" },
  { text: "Cover your eyes", keys: ["3"], action: "Hold", sense: "eyes" },
  { text: "Cover your mouth", keys: ["2"], action: "Hold", sense: "mouth" },
];
const FIRST_SENSE_STEP = STEPS.findIndex((step) => step.sense);

// The first run on the web: the bedroom door is locked and its key is on the desk (grab, use),
// then the three senses are taught one by one before the objective. The nanny is frozen and the
// night terror off meanwhile. Not on the cabinet (players have no keyboard there), not in
// `openAllDoors`, and only until it was finished once (localStorage)
export default class Tutorial {
  private world: World;
  private door: Door;
  private banner: ObjectiveBanner;
  private keyPrompt: KeyPrompt;
  private armed = false;
  private step = -1;
  private coverTime = 0;
  private nannyWasFrozen = false;
  private eyesWereEnabled = true;
  private unsubscribeGrabbed: () => void;
  private unsubscribeUnlocked: () => void;
  private debugFolder: FolderApi | null = null;

  constructor(
    world: World,
    door: Door,
    banner: ObjectiveBanner,
    keyPrompt: KeyPrompt
  ) {
    this.world = world;
    this.door = door;
    this.banner = banner;
    this.keyPrompt = keyPrompt;
    this.unsubscribeGrabbed = world.player.on("grabbed", ({ id }) => {
      if (id === KEY_ID && this.isStep(0)) this.next();
    });
    this.unsubscribeUnlocked = door.on("unlocked", () => {
      if (this.isStep(1)) this.next();
    });
    this.setDebug();
  }

  public shouldRun(): boolean {
    if (this.world.doors.openAll || Axis.ipcRenderer !== null) return false;

    try {
      return localStorage.getItem(STORAGE_KEY) === null;
    } catch {
      return true;
    }
  }

  // Before the wake-up: the door is shut by it, and must already be locked
  public arm(): void {
    const { nanny, senses, player } = this.world;
    this.armed = true;
    this.step = -1;
    this.door.setLockedBy(KEY_ID);
    player.setGrabbableEnabled(KEY_ID, true);
    this.nannyWasFrozen = nanny.frozen;
    nanny.frozen = true;
    this.eyesWereEnabled = senses.eyes.enabled;
    senses.eyes.enabled = false;
  }

  // When the player gets control
  public start(): void {
    if (!this.armed) return;

    this.goTo(0);
  }

  public update(delta: number): void {
    const sense = this.step >= 0 ? STEPS[this.step].sense : undefined;
    if (!sense) return;

    if (!this.world.senses[sense].cover.covered) {
      this.coverTime = 0;
      return;
    }

    this.coverTime += delta;
    if (this.coverTime >= COVER_TIME) this.next();
  }

  private isStep(index: number): boolean {
    return this.armed && this.step === index;
  }

  private next(): void {
    if (this.step + 1 < STEPS.length) this.goTo(this.step + 1);
    else this.finish();
  }

  private goTo(index: number): void {
    const { text, keys, action } = STEPS[index];
    this.step = index;
    this.coverTime = 0;
    // The body waits while the player has to act with the senses
    this.world.player.frozen = index >= FIRST_SENSE_STEP;
    this.banner.showStep(LABEL, text);
    this.keyPrompt.show(keys, action);
  }

  private finish(): void {
    this.restore();
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Private mode: the tutorial plays again next time
    }
    this.banner.show();
  }

  // Back to a normal run: nothing of the tutorial is left locked, frozen or hidden
  private restore(): void {
    const { nanny, senses, player } = this.world;
    if (this.armed) {
      nanny.frozen = this.nannyWasFrozen;
      senses.eyes.enabled = this.eyesWereEnabled;
    }

    this.armed = false;
    this.step = -1;
    this.coverTime = 0;
    player.frozen = false;
    this.keyPrompt.hide();
  }

  // Run after the world's reset (which shows every key again and relocks the doors)
  public reset(): void {
    this.restore();
    this.door.setLockedBy(null);
    this.world.player.setGrabbableEnabled(KEY_ID, false);
  }

  private setDebug(): void {
    const ui = this.world.experience.debug.ui;
    if (!ui) return;

    this.debugFolder = ui.addFolder({ title: "Tutorial", expanded: false });
    this.debugFolder
      .addButton({ title: "play on the next run (clears the saved flag)" })
      .on("click", () => {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Nothing saved to clear
        }
      });
  }

  public destroy(): void {
    this.unsubscribeGrabbed();
    this.unsubscribeUnlocked();
    this.debugFolder?.dispose();
  }
}
