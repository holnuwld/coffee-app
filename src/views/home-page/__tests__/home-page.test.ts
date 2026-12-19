import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MY_RECIPES } from "../../../shared/data/my-recipes.data";
import {
  felicitaConnectionStateSignal,
  scaleConnectionStateSignal,
} from "../../../shared/stores/device-connection.store";
import {
  __resetPourStudioForTests,
  setupSheetRecipeSignal,
} from "../../../shared/stores/pour-studio.store";
import { latestScaleReadingSignal } from "../../../shared/stores/telemetry.store";
import "../home-page";
import type { HomePage } from "../home-page";

describe("home-page", () => {
  let element: HomePage;

  beforeEach(async () => {
    __resetPourStudioForTests();
    felicitaConnectionStateSignal.value = "disconnected";
    scaleConnectionStateSignal.value = "disconnected";
    latestScaleReadingSignal.value = null;

    element = document.createElement("home-page") as HomePage;
    document.body.appendChild(element);
    await element.updateComplete;
  });

  afterEach(() => {
    element.remove();
    __resetPourStudioForTests();
    felicitaConnectionStateSignal.value = "disconnected";
    scaleConnectionStateSignal.value = "disconnected";
    latestScaleReadingSignal.value = null;
  });

  it("renders Brewing Station title, disconnected scale bar, and all 7 my recipes", () => {
    expect(element.shadowRoot?.querySelector(".brand-title")?.textContent).toBe("Brewing Station");
    expect(element.shadowRoot?.querySelector(".scale-name")?.textContent?.trim()).toBe(
      "저울 미연결",
    );
    const cards = element.shadowRoot?.querySelectorAll(".recipe-card");
    expect(cards).toHaveLength(MY_RECIPES.length);
  });

  it("filters recipes by dripper tag chip", async () => {
    const chips = Array.from(element.shadowRoot?.querySelectorAll(".chip") ?? []);
    const oreaChip = chips.find((chip) => chip.textContent?.trim() === "Orea") as
      | HTMLButtonElement
      | undefined;
    expect(oreaChip).toBeDefined();
    oreaChip?.click();
    await element.updateComplete;

    const cards = element.shadowRoot?.querySelectorAll(".recipe-card");
    expect(cards).toHaveLength(2);
  });

  it("opens the pre-brew setup sheet when a recipe card is tapped", async () => {
    const firstCard = element.shadowRoot?.querySelector(".recipe-card") as HTMLButtonElement;
    firstCard.click();
    await element.updateComplete;

    expect(setupSheetRecipeSignal.value?.id).toBe(MY_RECIPES[0].id);
  });

  it("shows live weight and flow when Felicita Arc is connected", async () => {
    felicitaConnectionStateSignal.value = "connected";
    latestScaleReadingSignal.value = {
      timeMs: 1000,
      weightGrams: 18.2,
      flowRateGramsPerSecond: 3.4,
      batteryPercent: 85,
    };
    await element.updateComplete;

    const bar = element.shadowRoot?.querySelector(".scale-bar");
    expect(bar?.classList.contains("connected")).toBe(true);
    expect(bar?.textContent).toContain("Felicita Arc · 85%");
    expect(bar?.textContent).toContain("18.2 g · 3.4 g/s");
  });
});
