import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_BEANS,
  DEFAULT_DRIPPERS,
  DEFAULT_FILTERS,
  MY_RECIPES,
  ODE_SSP_STEPS,
  formatGrindDisplay,
  isPlausibleCoffeeDose,
  scalePourRecipeForDose,
} from "../../data/my-recipes.data";
import {
  __resetPourStudioForTests,
  activePourRecipeSignal,
  addMyBean,
  addMyDripper,
  addMyFilter,
  applyCurrentWeightAsDoseAndTare,
  deletePourBrewLog,
  effectivePourRecipeSignal,
  getLastGrindIndex,
  myBeansSignal,
  myBrewLogsSignal,
  myDrippersSignal,
  myFiltersSignal,
  openFinishSheet,
  pourActualDoseSignal,
  pourElapsedSecondsSignal,
  pourFinalWeightSignal,
  pourPhaseSignal,
  processScaleWeightForPour,
  savePourBrewLog,
  setLastGrindIndex,
  setPourActualDose,
  startPourSession,
  startPourTimerManual,
  tareAndArmPour,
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

  it("defines Fellow Ode 1 (SSP MPv2) 31-step 1/3 scale with index 18 as '7'", () => {
    expect(ODE_SSP_STEPS).toHaveLength(31);
    expect(ODE_SSP_STEPS[0]).toBe("1");
    expect(ODE_SSP_STEPS[1]).toBe("1.3");
    expect(ODE_SSP_STEPS[2]).toBe("1.6");
    expect(ODE_SSP_STEPS[3]).toBe("2");
    expect(ODE_SSP_STEPS[15]).toBe("6");
    expect(ODE_SSP_STEPS[16]).toBe("6.3");
    expect(ODE_SSP_STEPS[17]).toBe("6.6");
    expect(ODE_SSP_STEPS[18]).toBe("7");
    expect(ODE_SSP_STEPS[30]).toBe("11");
    expect(formatGrindDisplay("ode1-ssp", 16)).toBe("6.3");
    expect(formatGrindDisplay("ode1-ssp", 18)).toBe("7");
    expect(formatGrindDisplay("c40-tiger", 24)).toBe("25클릭");
  });

  it("remembers the last grind setting per grinder", () => {
    setLastGrindIndex("ode1-ssp", 16);
    setLastGrindIndex("c40-tiger", 21);

    expect(getLastGrindIndex("ode1-ssp")).toBe(16);
    expect(getLastGrindIndex("c40-tiger")).toBe(21);
    // Unchanged grinder falls back to its defaultIndex
    expect(getLastGrindIndex("femobook-a2")).toBe(43);
  });

  it("supports manual timer start running past recipe totalTime and snapshots completion weight & time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-19T12:00:00Z"));
    const recipe = MY_RECIPES[0]; // totalTime: 150

    startPourSession(recipe, {
      bean: "에티오피아 워시드",
      waterTemp: 94,
      grinderId: "ode1-ssp",
      grindIndex: 16,
      dripper: "하리오 네오",
      filter: "T-90",
    });

    startPourTimerManual();
    expect(pourPhaseSignal.value).toBe("running");

    // Advance past totalTime (150s -> 175s) and confirm timer keeps running
    vi.advanceTimersByTime(175_000);
    expect(pourPhaseSignal.value).toBe("running");
    expect(pourElapsedSecondsSignal.value).toBe(175);

    latestScaleReadingSignal.value = {
      timeMs: 175_000,
      weightGrams: 248.6,
      flowRateGramsPerSecond: 0.4,
      batteryPercent: 85,
    };

    openFinishSheet();
    expect(pourPhaseSignal.value).toBe("stopped");
    expect(pourElapsedSecondsSignal.value).toBe(175);
    expect(pourFinalWeightSignal.value).toBe(248.6);

    // Lifting the carafe after finishing drops live weight to 0g, snapshot must remain frozen
    latestScaleReadingSignal.value = {
      timeMs: 176_000,
      weightGrams: 0,
      flowRateGramsPerSecond: 0,
      batteryPercent: 85,
    };
    openFinishSheet();
    expect(pourFinalWeightSignal.value).toBe(248.6);
    expect(pourElapsedSecondsSignal.value).toBe(175);
  });

  it("contains the 12 requested recipes", () => {
    expect(MY_RECIPES).toHaveLength(12);
    expect(MY_RECIPES.map((r) => r.title)).toEqual([
      "랜스 더블블룸 15g",
      "정인성 기본 스페셜티 18g",
      "SEY 베이비오 더블블룸 15g",
      "테츠 카스야 4:6 20g",
      "오레아 클라리멘토 15g",
      "용챔 라이트로스트 15g",
      "정인성 네오 15g",
      "UFO 공식 A필터",
      "플랫바텀 12g",
      "UFO 공식 F필터 15g",
      "오리가미 에어S 16g",
      "UFO V3 01 15g",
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

  it("scales pour recipe water targets proportionally and validates plausible coffee doses", () => {
    const lance = MY_RECIPES[0]; // 15g -> 250g (50 -> 100 -> 250)
    expect(isPlausibleCoffeeDose(15.6, 15)).toBe(true);
    expect(isPlausibleCoffeeDose(210, 15)).toBe(false);
    expect(isPlausibleCoffeeDose(2.5, 15)).toBe(false);

    const scaled = scalePourRecipeForDose(lance, 15.6);
    expect(scaled.dose).toBe(15.6);
    expect(scaled.water).toBe(260);
    expect(scaled.steps[0].target).toBe(52);
    expect(scaled.steps[0].delta).toBe(52);
    expect(scaled.steps[1].target).toBe(104);
    expect(scaled.steps[1].delta).toBe(52);
    expect(scaled.steps[2].target).toBe(260);
    expect(scaled.steps[2].delta).toBe(156);
  });

  it("never alters coffee dose on regular Tare, and scales explicitly via applyCurrentWeightAsDoseAndTare (Option C)", async () => {
    const lance = MY_RECIPES[0];
    startPourSession(lance, {
      bean: "에티오피아 워시드",
      waterTemp: 94,
      grinderId: "ode1-ssp",
      grindIndex: 18,
      dripper: "하리오 네오",
      filter: "T-90",
    });

    // Regular physical Tare after 15.6g MUST NOT auto-change dose
    processScaleWeightForPour(15.6, 0.0, 1000);
    processScaleWeightForPour(15.6, 0.0, 1200);
    processScaleWeightForPour(0.0, 0.0, 1400);
    expect(pourActualDoseSignal.value).toBeNull();
    expect(effectivePourRecipeSignal.value?.water).toBe(250);
    expect(pourPhaseSignal.value).toBe("armed");

    // Regular in-app Tare MUST NOT auto-change dose either
    latestScaleReadingSignal.value = {
      timeMs: 2000,
      weightGrams: 15.6,
      flowRateGramsPerSecond: 0,
      batteryPercent: 90,
    };
    await tareAndArmPour();
    expect(pourActualDoseSignal.value).toBeNull();
    expect(effectivePourRecipeSignal.value?.water).toBe(250);

    // Explicit button returns false when scale reads < 1.0g
    latestScaleReadingSignal.value = {
      timeMs: 2500,
      weightGrams: 0.4,
      flowRateGramsPerSecond: 0,
      batteryPercent: 90,
    };
    expect(await applyCurrentWeightAsDoseAndTare()).toBe(false);

    // Explicit button with 15.6g scales targets to 260g and arms auto-start
    latestScaleReadingSignal.value = {
      timeMs: 3000,
      weightGrams: 15.6,
      flowRateGramsPerSecond: 0,
      batteryPercent: 90,
    };
    processScaleWeightForPour(15.6, 0.0, 3200);
    expect(await applyCurrentWeightAsDoseAndTare()).toBe(true);
    expect(pourActualDoseSignal.value).toBe(15.6);
    expect(effectivePourRecipeSignal.value?.water).toBe(260);
    expect(effectivePourRecipeSignal.value?.steps[0].target).toBe(52);
    expect(pourPhaseSignal.value).toBe("armed");

    // Explicit button also allows scaling far outside +-40% (e.g. 15g -> 24g)
    latestScaleReadingSignal.value = {
      timeMs: 4000,
      weightGrams: 24.0,
      flowRateGramsPerSecond: 0,
      batteryPercent: 90,
    };
    expect(await applyCurrentWeightAsDoseAndTare()).toBe(true);
    expect(pourActualDoseSignal.value).toBe(24.0);
    expect(effectivePourRecipeSignal.value?.water).toBe(400);

    // Manual override and save
    setPourActualDose(16.2);
    expect(pourActualDoseSignal.value).toBe(16.2);
    expect(effectivePourRecipeSignal.value?.water).toBe(270);

    const saved = savePourBrewLog({
      elapsedSec: 155,
      finalWeight: 269.5,
      grindNext: "keep",
      tags: [],
      rating: 4,
      note: "",
    });
    expect(saved?.actualDose).toBe(16.2);
    expect(pourActualDoseSignal.value).toBeNull();
  });
});
