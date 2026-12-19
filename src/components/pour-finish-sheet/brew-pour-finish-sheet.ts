import { PourFinishSheet } from "./PourFinishSheet";

if (!customElements.get("brew-pour-finish-sheet")) {
  customElements.define("brew-pour-finish-sheet", PourFinishSheet);
}
