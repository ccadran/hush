import Fullscreen from "./Utils/Fullscreen";
import isMobileDevice from "./Utils/isMobileDevice";

const lightsMode = window.location.hash === "#lights";

// Nothing else is loaded on a phone: the game needs a keyboard and a good GPU
if (isMobileDevice()) {
  document.getElementById("loader")?.setAttribute("hidden", "");
  document.getElementById("mobile-block")?.removeAttribute("hidden");
} else {
  const canvas = document.getElementById("canvas-3d") as HTMLCanvasElement;
  document.body.classList.toggle("lights-mode", lightsMode);
  new Fullscreen();
  void import("./Experience/Experience").then(({ default: Experience }) => {
    new Experience(canvas, lightsMode);
  });
}

window.addEventListener("hashchange", () => {
  if ((window.location.hash === "#lights") !== lightsMode)
    window.location.reload();
});
