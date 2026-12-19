import { PourSetupSheet } from "./PourSetupSheet";

if (!customElements.get("brew-pour-setup-sheet")) {
  customElements.define("brew-pour-setup-sheet", PourSetupSheet);
}
