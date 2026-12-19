import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  __resetPourStudioForTests,
  myBrewLogsSignal,
} from "../../../shared/stores/pour-studio.store";
import { savedBrewsSignal } from "../../../shared/stores/brew.store";
import "../saved-page";
import type { SavedPage } from "../saved-page";

describe("saved-page", () => {
  let element: SavedPage;

  beforeEach(async () => {
    __resetPourStudioForTests();
    savedBrewsSignal.value = [];

    element = document.createElement("saved-page") as SavedPage;
    document.body.appendChild(element);
    await element.updateComplete;
  });

  afterEach(() => {
    element.remove();
    __resetPourStudioForTests();
    savedBrewsSignal.value = [];
  });

  it("renders the empty state when no brew logs exist", () => {
    expect(element.shadowRoot?.querySelector(".empty-card")).not.toBeNull();
  });

  it("renders saved pour logs with duration, grindNext badge, tags, and note", async () => {
    myBrewLogsSignal.value = [
      {
        id: "log-1",
        recipeId: "lance-double-bloom-15g",
        recipeTitle: "랜스 더블블룸 15g",
        bean: "에티오피아 워시드",
        waterTemp: 94,
        grinderId: "ode1-ssp",
        grinderName: "펠로우 오드1 (SSP MPv2)",
        grindDisplay: "7 (25클릭)",
        dripper: "하리오 네오",
        filter: "T-90",
        finalWeight: 250.3,
        elapsedSec: 155,
        grindNext: "finer",
        tags: ["단맛 좋음"],
        rating: 5,
        note: "클린하고 화사함",
        createdAt: Date.now(),
      },
    ];
    await element.updateComplete;

    const card = element.shadowRoot?.querySelector(".log-card");
    expect(card).not.toBeNull();
    expect(card?.textContent).toContain("랜스 더블블룸 15g");
    expect(card?.textContent).toContain("02:35 · 250.3g");
    expect(card?.textContent).toContain("다음: 가늘게");
    expect(card?.textContent).toContain("94°C");
    expect(card?.textContent).toContain("단맛 좋음");
    expect(card?.textContent).toContain("클린하고 화사함");
  });

  it("allows inline editing of brew duration and note", async () => {
    myBrewLogsSignal.value = [
      {
        id: "log-2",
        recipeId: "jung-insung-neo-15g",
        recipeTitle: "정인성 네오 15g",
        bean: "케냐 AA",
        waterTemp: 94,
        grinderId: "c40-tiger",
        grinderName: "코만단테 C40 랩시리즈 타이거샤크",
        grindDisplay: "25클릭",
        dripper: "하리오 네오",
        filter: "T-90",
        finalWeight: 225.0,
        elapsedSec: 160,
        grindNext: "keep",
        tags: [],
        rating: 4,
        note: "",
        createdAt: Date.now(),
      },
    ];
    await element.updateComplete;

    const editBtn = element.shadowRoot?.querySelector(".footer-btns .btn-sm") as HTMLButtonElement;
    editBtn.click();
    await element.updateComplete;

    const minInput = element.shadowRoot?.querySelector(
      'input[aria-label="분"]',
    ) as HTMLInputElement;
    minInput.value = "3";
    minInput.dispatchEvent(new Event("input"));

    const noteArea = element.shadowRoot?.querySelector(".textarea-input") as HTMLTextAreaElement;
    noteArea.value = "다음엔 1클릭 굵게";
    noteArea.dispatchEvent(new Event("input"));

    const saveBtn = element.shadowRoot?.querySelector(".btn-primary-sm") as HTMLButtonElement;
    saveBtn.click();
    await element.updateComplete;

    expect(myBrewLogsSignal.value[0].elapsedSec).toBe(220);
    expect(myBrewLogsSignal.value[0].note).toBe("다음엔 1클릭 굵게");
  });
});
