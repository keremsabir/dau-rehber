import { initKvkk } from "./onay.js";
import { initPersist, initResume } from "./devam.js";
import { initA11y } from "./okunabilirlik.js";

window.addEventListener("load", () => {
  initA11y();
  initKvkk();
  initPersist();
  initResume();
});
