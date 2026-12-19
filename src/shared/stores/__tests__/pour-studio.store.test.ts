import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_BEANS,
  DEFAULT_DRIPPERS,
  DEFAULT_FILTERS,
  MY_RECIPES,
  ODE_SSP_STEPS,
  formatGrindDisplay,
} from "../../data/my-recipes.data";
import {
  __resetPourStudioForTests,
  activePourRecipeSignal,
  addMyBean,
  addMyDripper,
  addMyFilter,
  deletePourBrewLog,
  myBeansSignal,
  myBrewLogsSignal,
  myDrippersSignal,
  myFiltersSignal,
  pourElapsedSecondsSignal,
  pourPhaseSignal,
  processScaleWeightForPour,
  savePourBrewLog,
  startPourSession,
  updatePourBrewLog,
} from "../pour-studio.store";
import { latestScaleReadingSignal } from "../telemetry.store";

describe("my-recipes.data & pour-studio.store", () => {
  beforeEach(() => {
    latestScaleReadingSignal.value = null;
    __resetPourStudioForTests();
    myBeansSignal.value = [...DEFAULT_BEANS];
    myDrippersSignal.value = [...DEFAULT_DRIPPERS];
    myFiltersSignal.value = [...DEFAULT_FILTERS];
    window.history.pushState({}, "", "/");
  });

  afterEach(() => {
    vi.useRealTimers();
    __resetPourStudioForTests();
    latestScaleReadingSignal.value = null;
  });

  it("defines Fellow Ode 1 (SSP MPv2) 41-step scale with index 24 as '7' (25th step)", () => {
    expect(ODE_SSP_STEPS).toHaveLength(41);
    expect(ODE_SSP_STEPS[0]).toBe("1");
    expect(ODE_SSP_STEPS[1]).toBe("1.1");
    expect(ODE_SSP_STEPS[4]).toBe("2");
    expect(ODE_SSP_STEPS[24]).toBe("7");
    expect(ODE_SSP_STEPS[40]).toBe("11");
    expect(formatGrindDisplay("ode1-ssp", 24)).toBe("7 (25클릭)");
  });

  it("contains the 7 requested recipes", () => {
    expect(MY_RECIPES).toHaveLength(7);
    expect(MY_RECIPES.map((r) => r.title)).toEqual([
      "랜스 더블블룸 15g",
      "정인성 기본 스페셜티 18g",
      "SEY 베이비오 더블블룸 15g",
      "테츠 카스야 4:6 20g",
      "오레아 클라리멘토 15g",
      "용챔 라이트로스트 15g",
      "정인성 네오 15g",
    ]);
  });

  it("arms automatically at 0.0g and starts timer when water pour >= 1.5g is detected", () => {
    const recipe = MY_RECIPES[0];
    startPourSession(recipe, {
      bean: "에티오피아 워시드",
      waterTemp: 94,
      grinderId: "ode1-ssp",
      grindIndex: 24,
      dripper: "하리오 네오",
      filter: "T-90",
    });

    expect(activePourRecipeSignal.value?.id).toBe(recipe.id);
    expect(pourPhaseSignal.value).toBe("armed");
    expect(window.location.pathname).toBe("/timer");

    processScaleWeightForPour(0.4, 0.2, 1000);
    expect(pourPhaseSignal.value).toBe("armed");

    processScaleWeightForPour(2.0, 2.5, 1500);
    expect(pourPhaseSignal.value).toBe("running");
  });

  it("detects physical scale Tare (15g -> 0g) and resets accidental start within 3 seconds", () => {
    const recipe = MY_RECIPES[0];
    startPourSession(recipe, {
      bean: "케냐 AA",
      waterTemp: 93,
      grinderId: "c40-tiger",
      grindIndex: 24,
      dripper: "V60",
      filter: "T-90",
    });

    // Accidental bean-drop triggers start, then physical Tare resets back to armed
    processScaleWeightForPour(15.0, 4.0, 1000);
    expect(pourPhaseSignal.value).toBe("running");

    pourElapsedSecondsSignal.value = 1;
    processScaleWeightForPour(0.0, 0.0, 2000);
    expect(pourPhaseSignal.value).toBe("armed");
    expect(pourElapsedSecondsSignal.value).toBe(0);

    // Subsequent pour starts cleanly
    processScaleWeightForPour(3.2, 3.0, 3000);
    expect(pourPhaseSignal.value).toBe("running");
  });

  it("deduplicates custom beans, drippers, and filters", () => {
    addMyBean("  과테말라 안티구아 ");
    addMyBean("과테말라 안티구아");
    addMyDripper("오리가미 S");
    addMyFilter("아바카+");

    expect(myBeansSignal.value).toContain("과테말라 안티구아");
    expect(myBeansSignal.value.filter((x) => x === "과테말라 안티구아")).toHaveLength(1);
    expect(myDrippersSignal.value).toContain("오리가미 S");
    expect(myFiltersSignal.value).toContain("아바카+");
  });

  it("saves, updates (including edited elapsedSec), and deletes brew logs", () => {
    startPourSession(MY_RECIPES[0], {
      bean: "콜롬비아 게이샤",
      waterTemp: 94,
      grinderId: "ode1-ssp",
      grindIndex: 24,
      dripper: "하리오 네오",
      filter: "T-90",
    });

    const saved = savePourBrewLog({
      elapsedSec: 155,
      finalWeight: 250.4,
      grindNext: "finer",
      tags: ["단맛 좋음", "클린함"],
      rating: 5,
      note: "향미 화사함",
    });

    expect(saved).not.toBeNull();
    expect(window.location.pathname).toBe("/saved");
    expect(myBrewLogsSignal.value).toHaveLength(1);
    expect(myBrewLogsSignal.value[0].elapsedSec).toBe(155);
    expect(myBrewLogsSignal.value[0].grindNext).toBe("finer");

    updatePourBrewLog(saved!.id, {
      elapsedSec: 162,
      grindNext: "coarser",
      tags: ["밸런스"],
      note: "수정된 후기",
    });

    expect(myBrewLogsSignal.value[0].elapsedSec).toBe(162);
    expect(myBrewLogsSignal.value[0].grindNext).toBe("coarser");
    expect(myBrewLogsSignal.value[0].tags).toEqual(["밸런스"]);
    expect(myBrewLogsSignal.value[0].note).toBe("수정된 후기");

    deletePourBrewLog(saved!.id);
    expect(myBrewLogsSignal.value).toHaveLength(0);
  });
});
