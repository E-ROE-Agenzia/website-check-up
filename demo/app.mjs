import { mountCheckUp } from "../src/browser.mjs";
import sample from "../examples/before.html";
mountCheckUp(document.querySelector("[data-check-up]"), sample);
