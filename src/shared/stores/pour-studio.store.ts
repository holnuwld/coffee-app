import { computed, effect, signal } from "@lit-labs/preact-signals";
import {
  DEFAULT_BEANS,
  DEFAULT_DRIPPERS,
  DEFAULT_FILTERS,
  GRINDERS,
  type GrindNextDirection,
  type IBrewSetupDraft,
  type IMyBrewLog,
  type IMyBrewRecipe,
  formatGrindDisplay,
  getGrinderById,
  scalePourRecipeForDose,
} from "../data/my-recipes.data";
import { navigateTo } from "../utilities/navigation.utility";
import { tareActiveScale } from "./device-connection.store";
import { persistentSignal } from "./persistent-signal";
import { latestScaleReadingSignal } from "./telemetry.store";

export type PourSessionPhase = "idle" | "settling" | "armed" | "running" | "stopped";

export interface IPourChartSample {
  /** Elapsed seconds since auto-start. */
  t: number;
  /** Weight in grams. */
  w: number;
  /** Flow rate in g/s (clamped >= 0 for display). */
  f: number;
}

export interface ISavePourBrewInput {
  elapsedSec: number;
  finalWeight: number;
  grindNext: GrindNextDirection;
  tags: string[];
  rating: number;
  note: string;
}

const DEFAULT_LAST_SETUP: IBrewSetupDraft = {
  bean: DEFAULT_BEANS[0],
  waterTemp: 93,
  grinderId: GRINDERS[0].id,
  grindIndex: GRINDERS[0].defaultIndex,
  dripper: DEFAULT_DRIPPERS[0],
  filter: DEFAULT_FILTERS[0],
};

// Persistent user preferences & logs (IndexedDB via persistentSignal)
export const myBeansSignal = persistentSignal<string[]>([...DEFAULT_BEANS], {
  key: "pour-my-beans",
});
export const myDrippersSignal = persistentSignal<string[]>([...DEFAULT_DRIPPERS], {
  key: "pour-my-drippers",
});
export const myFiltersSignal = persistentSignal<string[]>([...DEFAULT_FILTERS], {
  key: "pour-my-filters",
});
export const myLastSetupSignal = persistentSignal<IBrewSetupDraft>(
  { ...DEFAULT_LAST_SETUP },
  { key: "pour-last-setup" },
);
export const myLastGrindByGrinderSignal = persistentSignal<Record<string, number>>(
  {},
  { key: "pour-last-grind-by-grinder" },
);
export const myBrewLogsSignal = persistentSignal<IMyBrewLog[]>([], {
  key: "pour-my-brew-logs",
});

// Ephemeral active brewing session state
export const activePourRecipeSignal = signal<IMyBrewRecipe | null>(null);
export const activePourSetupSignal = signal<IBrewSetupDraft | null>(null);
export const pourActualDoseSignal = signal<number | null>(null);
export const effectivePourRecipeSignal = computed<IMyBrewRecipe | null>(() => {
  const base = activePourRecipeSignal.value;
  if (!base) return null;
  const actual = pourActualDoseSignal.value;
  return actual !== null ? scalePourRecipeForDose(base, actual) : base;
});
export const pourPhaseSignal = signal<PourSessionPhase>("idle");
export const pourElapsedSecondsSignal = signal(0);
export const pourFinalWeightSignal = signal(0);
export const pourSamplesSignal = signal<IPourChartSample[]>([]);
export const setupSheetRecipeSignal = signal<IMyBrewRecipe | null>(null);
export const finishSheetOpenSignal = signal(false);

const clampGrindIndex = (grinderId: string, index: number): number => {
  const grinder = getGrinderById(grinderId);
  return Math.max(0, Math.min(grinder.steps.length - 1, index));
};

export const getLastGrindIndex = (grinderId: string): number => {
  const grinder = getGrinderById(grinderId);
  const saved = myLastGrindByGrinderSignal.value[grinder.id];
  if (typeof saved === "number" && Number.isFinite(saved)) {
    return clampGrindIndex(grinder.id, saved);
  }
  const last = myLastSetupSignal.value;
  if (last.grinderId === grinder.id && Number.isFinite(last.grindIndex)) {
    return clampGrindIndex(grinder.id, last.grindIndex);
  }
  return grinder.defaultIndex;
};

export const setLastGrindIndex = (grinderId: string, grindIndex: number): void => {
  const grinder = getGrinderById(grinderId);
  const clamped = clampGrindIndex(grinder.id, grindIndex);
  myLastGrindByGrinderSignal.value = {
    ...myLastGrindByGrinderSignal.value,
    [grinder.id]: clamped,
  };
  myLastSetupSignal.value = {
    ...myLastSetupSignal.value,
    grinderId: grinder.id,
    grindIndex: clamped,
  };
};

const MAX_POUR_SAMPLES = 600;
const PRE_TARE_WINDOW_MS = 2500;
const MAX_PRE_TARE_SAMPLES = 30;

const TARE_SETTLE_MS = 400;
const LIFT_SETTLE_MS = 800;
const DISTURBANCE_SETTLE_MS = 600;
const POUR_MIN_CANDIDATE_DELTA_G = 0.4;
const POUR_MIN_START_DELTA_G = 2.0;
const POUR_MIN_RISE_G = 1.0;
const POUR_MIN_DURATION_MS = 500;
const POUR_MIN_SAMPLES = 3;
const POUR_MIN_FLOW_GPS = 1.0;
const POUR_MAX_FLOW_GPS = 25.0;
const POUR_BACKTRACK_TOL_G = 0.3;
const LIFT_WEIGHT_THRESHOLD_G = -2.0;
const IMPACT_STEP_DELTA_G = 15.0;

type PendingArmMode = "after-tare" | "after-lift" | "after-disturbance" | null;

interface IPourCandidateSample {
  t: number;
  w: number;
  f: number;
}

interface IPourCandidate {
  startMs: number;
  firstWeight: number;
  peakWeight: number;
  samples: IPourCandidateSample[];
}

let armedBaseWeight = 0;
let prevWeightGrams = 0;
let brewStartedAtMs = 0;
let brewSampleOriginMs = 0;
let pendingArmMode: PendingArmMode = null;
let zeroStableSinceMs: number | null = null;
let pourCandidate: IPourCandidate | null = null;
let elapsedInterval: ReturnType<typeof setInterval> | null = null;
let recentPreTareWeights: Array<{ t: number; w: number }> = [];

const getSettleCriteria = (
  mode: Exclude<PendingArmMode, null>,
): { settleMs: number; zeroTol: number; stabilityTol: number } => {
  if (mode === "after-lift") {
    return { settleMs: LIFT_SETTLE_MS, zeroTol: 0.5, stabilityTol: 0.3 };
  }
  if (mode === "after-disturbance") {
    return { settleMs: DISTURBANCE_SETTLE_MS, zeroTol: 0.5, stabilityTol: 0.3 };
  }
  return { settleMs: TARE_SETTLE_MS, zeroTol: 0.3, stabilityTol: 0.25 };
};

const enterSettling = (mode: Exclude<PendingArmMode, null>, stableAtMs: number | null = null): void => {
  pendingArmMode = mode;
  zeroStableSinceMs = stableAtMs;
  pourCandidate = null;
  armedBaseWeight = 0;
  pourPhaseSignal.value = "settling";
};

const resolvePreTareWeight = (fallbackWeight: number): number => {
  // Scan backwards for a settled plateau to ignore brief button-press spikes right before Tare.
  for (let i = recentPreTareWeights.length - 1; i >= 1; i--) {
    const a = recentPreTareWeights[i];
    const b = recentPreTareWeights[i - 1];
    if (a.w >= 2.0 && b.w >= 2.0 && Math.abs(a.w - b.w) <= 0.3) {
      return a.w;
    }
  }
  return fallbackWeight;
};

export const setPourActualDose = (doseGrams: number | null): void => {
  if (doseGrams === null || !Number.isFinite(doseGrams) || doseGrams <= 0) {
    pourActualDoseSignal.value = null;
    return;
  }
  const clamped = Math.max(1, Math.min(200, doseGrams));
  const rounded = Number(clamped.toFixed(1));
  const base = activePourRecipeSignal.peek();
  if (base && Math.abs(rounded - base.dose) < 0.05) {
    pourActualDoseSignal.value = null;
    return;
  }
  pourActualDoseSignal.value = rounded;
};

const clearElapsedInterval = (): void => {
  if (elapsedInterval !== null) {
    clearInterval(elapsedInterval);
    elapsedInterval = null;
  }
};

const startPourTimerAt = (
  startedAtMs: number,
  currentNowMs: number,
  initialSamples: IPourCandidateSample[],
): void => {
  if (pourPhaseSignal.peek() === "running") return;
  const backdateOffsetMs = Math.max(0, currentNowMs - startedAtMs);
  pendingArmMode = null;
  zeroStableSinceMs = null;
  pourCandidate = null;
  pourPhaseSignal.value = "running";
  brewStartedAtMs = Date.now() - backdateOffsetMs;
  brewSampleOriginMs = startedAtMs;
  pourElapsedSecondsSignal.value = Math.max(0, Math.floor(backdateOffsetMs / 1000));
  pourSamplesSignal.value = initialSamples.map((sample) => ({
    t: Math.max(0, (sample.t - startedAtMs) / 1000),
    w: sample.w,
    f: Math.max(0, sample.f),
  }));

  clearElapsedInterval();
  elapsedInterval = setInterval(() => {
    pourElapsedSecondsSignal.value = Math.max(0, Math.floor((Date.now() - brewStartedAtMs) / 1000));
  }, 250);
};

export const startPourTimerManual = (): void => {
  if (!activePourRecipeSignal.value || pourPhaseSignal.value === "running") return;
  const latest = latestScaleReadingSignal.value;
  const now = Date.now();
  startPourTimerAt(now, now, [
    {
      t: now,
      w: latest?.weightGrams ?? 0,
      f: Math.max(0, latest?.flowRateGramsPerSecond ?? 0),
    },
  ]);
};

/**
 * Pure-ish scale reading processor exported for deterministic unit tests.
 * Handles:
 * 1. Physical Tare detection (weight drops from >= 2g to <= 0.3g) -> enters settling phase
 *    and resets an accidental start within the first 3 seconds.
 * 2. Settling guard after Tare, dripper lift/place-back, or hard impact before arming.
 * 3. Sustained monotonic water pour detection while armed (backdating start to initial rise).
 * 4. Chart sample recording while running.
 */
export const processScaleWeightForPour = (
  weightGrams: number,
  flowRate: number,
  nowMs: number = Date.now(),
): void => {
  if (!activePourRecipeSignal.peek()) {
    prevWeightGrams = weightGrams;
    return;
  }

  const phase = pourPhaseSignal.peek();
  if (phase === "stopped") {
    prevWeightGrams = weightGrams;
    return;
  }

  const prev = prevWeightGrams;
  const stepDelta = weightGrams - prev;
  prevWeightGrams = weightGrams;

  // Detect physical Tare on the scale — only enters settling (never alters coffee dose automatically).
  // Do not downgrade an active lift/disturbance lockout back to the shorter tare settle window on landing bounce.
  if (
    prev >= 2.0 &&
    Math.abs(weightGrams) <= 0.3 &&
    pendingArmMode !== "after-lift" &&
    pendingArmMode !== "after-disturbance"
  ) {
    if (phase === "idle" || phase === "settling" || phase === "armed") {
      recentPreTareWeights = [];
      enterSettling("after-tare", nowMs);
      return;
    }
    if (phase === "running" && pourElapsedSecondsSignal.peek() <= 3) {
      recentPreTareWeights = [];
      clearElapsedInterval();
      pourElapsedSecondsSignal.value = 0;
      pourSamplesSignal.value = [];
      enterSettling("after-tare", nowMs);
      return;
    }
  }

  if (phase !== "running" || pourElapsedSecondsSignal.peek() <= 3) {
    if (weightGrams >= 2.0) {
      recentPreTareWeights.push({ t: nowMs, w: weightGrams });
      const cutoff = nowMs - PRE_TARE_WINDOW_MS;
      recentPreTareWeights = recentPreTareWeights
        .filter((sample) => sample.t >= cutoff)
        .slice(-MAX_PRE_TARE_SAMPLES);
    }
  }

  if (pendingArmMode !== null) {
    const { settleMs, zeroTol, stabilityTol } = getSettleCriteria(pendingArmMode);
    if (Math.abs(weightGrams) <= zeroTol && Math.abs(stepDelta) <= stabilityTol) {
      if (zeroStableSinceMs === null) {
        zeroStableSinceMs = nowMs;
      } else if (nowMs - zeroStableSinceMs >= settleMs) {
        pendingArmMode = null;
        zeroStableSinceMs = null;
        pourCandidate = null;
        armedBaseWeight = weightGrams;
        pourPhaseSignal.value = "armed";
      }
    } else {
      zeroStableSinceMs = null;
    }
    return;
  }

  if (pourPhaseSignal.peek() === "armed") {
    // Lift guard: lifting the dripper drops weight sharply below zero.
    if (weightGrams <= LIFT_WEIGHT_THRESHOLD_G) {
      enterSettling("after-lift", null);
      return;
    }
    // Hard impact guard: placing the dripper back or slapping the scale causes a large single-step jump.
    if (stepDelta > IMPACT_STEP_DELTA_G) {
      enterSettling("after-disturbance", null);
      return;
    }

    const delta = weightGrams - armedBaseWeight;
    if (pourCandidate === null) {
      if (delta >= POUR_MIN_CANDIDATE_DELTA_G) {
        pourCandidate = {
          startMs: nowMs,
          firstWeight: weightGrams,
          peakWeight: weightGrams,
          samples: [{ t: nowMs, w: weightGrams, f: Math.max(0, flowRate) }],
        };
      }
      return;
    }

    // Reject bed-leveling taps and landing bounce if weight falls back below zero threshold or dips off peak.
    if (
      delta < POUR_MIN_CANDIDATE_DELTA_G ||
      weightGrams < pourCandidate.peakWeight - POUR_BACKTRACK_TOL_G
    ) {
      pourCandidate = null;
      return;
    }

    pourCandidate.peakWeight = Math.max(pourCandidate.peakWeight, weightGrams);
    pourCandidate.samples.push({ t: nowMs, w: weightGrams, f: Math.max(0, flowRate) });

    const durationMs = nowMs - pourCandidate.startMs;
    const rise = weightGrams - pourCandidate.firstWeight;
    const avgFlow = durationMs > 0 ? (rise / durationMs) * 1000 : 0;

    if (durationMs >= POUR_MIN_DURATION_MS && pourCandidate.samples.length >= POUR_MIN_SAMPLES) {
      if (avgFlow > POUR_MAX_FLOW_GPS) {
        enterSettling("after-disturbance", null);
        return;
      }
      if (
        delta >= POUR_MIN_START_DELTA_G &&
        rise >= POUR_MIN_RISE_G &&
        avgFlow >= POUR_MIN_FLOW_GPS &&
        avgFlow <= POUR_MAX_FLOW_GPS
      ) {
        const candidate = pourCandidate;
        startPourTimerAt(candidate.startMs, nowMs, candidate.samples);
        return;
      }
    }
    return;
  }

  if (pourPhaseSignal.peek() === "running") {
    const t = Math.max(0, (nowMs - brewSampleOriginMs) / 1000);
    const next = [...pourSamplesSignal.peek(), { t, w: weightGrams, f: Math.max(0, flowRate) }];
    pourSamplesSignal.value = next.slice(-MAX_POUR_SAMPLES);
  }
};

// Wire live BLE telemetry into the active pour-over session automatically.
effect(() => {
  const reading = latestScaleReadingSignal.value;
  if (!reading) return;
  processScaleWeightForPour(reading.weightGrams, reading.flowRateGramsPerSecond, Date.now());
});

const appendUnique = (list: string[], raw: string): string[] => {
  const trimmed = raw.trim();
  if (!trimmed || list.includes(trimmed)) return list;
  return [...list, trimmed];
};

export const addMyBean = (name: string): void => {
  myBeansSignal.value = appendUnique(myBeansSignal.value, name);
};

export const addMyDripper = (name: string): void => {
  myDrippersSignal.value = appendUnique(myDrippersSignal.value, name);
};

export const addMyFilter = (name: string): void => {
  myFiltersSignal.value = appendUnique(myFiltersSignal.value, name);
};

export const openSetupSheetForRecipe = (recipe: IMyBrewRecipe): void => {
  setupSheetRecipeSignal.value = recipe;
};

export const closeSetupSheet = (): void => {
  setupSheetRecipeSignal.value = null;
};

export const startPourSession = (recipe: IMyBrewRecipe, setup: IBrewSetupDraft): void => {
  const clamped = clampGrindIndex(setup.grinderId, setup.grindIndex);
  const normalizedSetup: IBrewSetupDraft = { ...setup, grindIndex: clamped };
  myLastSetupSignal.value = normalizedSetup;
  setLastGrindIndex(normalizedSetup.grinderId, clamped);
  activePourRecipeSignal.value = recipe;
  activePourSetupSignal.value = normalizedSetup;
  setupSheetRecipeSignal.value = null;
  finishSheetOpenSignal.value = false;

  clearElapsedInterval();
  pourElapsedSecondsSignal.value = 0;
  pourFinalWeightSignal.value = 0;
  pourActualDoseSignal.value = null;
  recentPreTareWeights = [];
  pourSamplesSignal.value = [];

  const currentWeight = latestScaleReadingSignal.value?.weightGrams ?? 0;
  prevWeightGrams = currentWeight;
  pendingArmMode = null;
  zeroStableSinceMs = null;
  pourCandidate = null;
  armedBaseWeight = 0;
  pourPhaseSignal.value = "idle";

  navigateTo("/timer");
};

export const tareAndArmPour = async (): Promise<void> => {
  await tareActiveScale();
  recentPreTareWeights = [];
  if (pourPhaseSignal.peek() !== "running") {
    enterSettling("after-tare", null);
  }
};

/**
 * Option C explicit dose capture: applies the current settled scale weight as actual coffee dose
 * (scaling brew-ratio water targets proportionally), then tares and enters settling before arming.
 */
export const applyCurrentWeightAsDoseAndTare = async (): Promise<boolean> => {
  const phase = pourPhaseSignal.peek();
  if (phase === "running" && pourElapsedSecondsSignal.peek() > 10) return false;
  const liveWeight = latestScaleReadingSignal.peek()?.weightGrams ?? prevWeightGrams;
  const candidate =
    recentPreTareWeights.length > 0 ? resolvePreTareWeight(liveWeight) : liveWeight;
  if (!Number.isFinite(candidate) || candidate < 1.0 || candidate > 200) {
    return false;
  }
  setPourActualDose(candidate);
  await tareActiveScale();
  clearElapsedInterval();
  recentPreTareWeights = [];
  pourElapsedSecondsSignal.value = 0;
  pourSamplesSignal.value = [];
  enterSettling("after-tare", null);
  return true;
};

export const resetPourSession = (): void => {
  clearElapsedInterval();
  pourElapsedSecondsSignal.value = 0;
  pourFinalWeightSignal.value = 0;
  recentPreTareWeights = [];
  pourSamplesSignal.value = [];
  finishSheetOpenSignal.value = false;
  pourCandidate = null;

  const currentWeight = latestScaleReadingSignal.value?.weightGrams ?? 0;
  prevWeightGrams = currentWeight;
  if (Math.abs(currentWeight) <= 0.5) {
    enterSettling("after-tare", null);
  } else {
    pendingArmMode = null;
    zeroStableSinceMs = null;
    armedBaseWeight = 0;
    pourPhaseSignal.value = "idle";
  }
};

export const exitPourSession = (): void => {
  clearElapsedInterval();
  activePourRecipeSignal.value = null;
  activePourSetupSignal.value = null;
  finishSheetOpenSignal.value = false;
  pendingArmMode = null;
  zeroStableSinceMs = null;
  pourCandidate = null;
  brewSampleOriginMs = 0;
  pourPhaseSignal.value = "idle";
  pourElapsedSecondsSignal.value = 0;
  pourFinalWeightSignal.value = 0;
  pourActualDoseSignal.value = null;
  recentPreTareWeights = [];
  pourSamplesSignal.value = [];
  navigateTo("/");
};

export const openFinishSheet = (): void => {
  if (pourPhaseSignal.value !== "stopped") {
    if (pourPhaseSignal.value === "running" && brewStartedAtMs > 0) {
      pourElapsedSecondsSignal.value = Math.max(
        0,
        Math.floor((Date.now() - brewStartedAtMs) / 1000),
      );
    }
    const latestWeight = latestScaleReadingSignal.value?.weightGrams;
    const samples = pourSamplesSignal.value;
    const capturedWeight =
      latestWeight !== undefined
        ? latestWeight
        : samples.length > 0
          ? samples[samples.length - 1].w
          : 0;
    pourFinalWeightSignal.value = Math.max(0, Number(capturedWeight.toFixed(1)));
  }
  clearElapsedInterval();
  pourPhaseSignal.value = "stopped";
  finishSheetOpenSignal.value = true;
};

export const closeFinishSheet = (): void => {
  finishSheetOpenSignal.value = false;
};

export const savePourBrewLog = (input: ISavePourBrewInput): IMyBrewLog | null => {
  const recipe = activePourRecipeSignal.value;
  const setup = activePourSetupSignal.value;
  if (!recipe || !setup) return null;

  const grinder = getGrinderById(setup.grinderId);
  const log: IMyBrewLog = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    recipeId: recipe.id,
    recipeTitle: recipe.title,
    bean: setup.bean,
    waterTemp: setup.waterTemp,
    grinderId: grinder.id,
    grinderName: grinder.name,
    grindDisplay: formatGrindDisplay(setup.grinderId, setup.grindIndex),
    dripper: setup.dripper,
    filter: setup.filter,
    finalWeight: input.finalWeight,
    actualDose: pourActualDoseSignal.peek() ?? recipe.dose,
    elapsedSec: Math.max(0, Math.round(input.elapsedSec)),
    grindNext: input.grindNext,
    tags: [...input.tags],
    rating: input.rating,
    note: input.note.trim(),
    createdAt: Date.now(),
  };

  myBrewLogsSignal.value = [log, ...myBrewLogsSignal.value];
  clearElapsedInterval();
  activePourRecipeSignal.value = null;
  activePourSetupSignal.value = null;
  finishSheetOpenSignal.value = false;
  pendingArmMode = null;
  zeroStableSinceMs = null;
  pourCandidate = null;
  brewSampleOriginMs = 0;
  pourPhaseSignal.value = "idle";
  pourElapsedSecondsSignal.value = 0;
  pourFinalWeightSignal.value = 0;
  pourActualDoseSignal.value = null;
  recentPreTareWeights = [];
  pourSamplesSignal.value = [];
  navigateTo("/saved");
  return log;
};

export const updatePourBrewLog = (
  id: string,
  patch: Partial<Pick<IMyBrewLog, "elapsedSec" | "grindNext" | "tags" | "rating" | "note">>,
): void => {
  myBrewLogsSignal.value = myBrewLogsSignal.value.map((entry) =>
    entry.id === id
      ? {
          ...entry,
          ...patch,
          elapsedSec:
            patch.elapsedSec !== undefined
              ? Math.max(0, Math.round(patch.elapsedSec))
              : entry.elapsedSec,
          note: patch.note !== undefined ? patch.note.trim() : entry.note,
        }
      : entry,
  );
};

export const deletePourBrewLog = (id: string): void => {
  myBrewLogsSignal.value = myBrewLogsSignal.value.filter((entry) => entry.id !== id);
};

/** Test helper to reset internal module state between unit tests. */
export const __resetPourStudioForTests = (): void => {
  clearElapsedInterval();
  armedBaseWeight = 0;
  prevWeightGrams = 0;
  brewStartedAtMs = 0;
  brewSampleOriginMs = 0;
  pendingArmMode = null;
  zeroStableSinceMs = null;
  pourCandidate = null;
  recentPreTareWeights = [];
  activePourRecipeSignal.value = null;
  activePourSetupSignal.value = null;
  pourActualDoseSignal.value = null;
  pourPhaseSignal.value = "idle";
  pourElapsedSecondsSignal.value = 0;
  pourFinalWeightSignal.value = 0;
  pourSamplesSignal.value = [];
  setupSheetRecipeSignal.value = null;
  finishSheetOpenSignal.value = false;
  myLastSetupSignal.value = { ...DEFAULT_LAST_SETUP };
  myLastGrindByGrinderSignal.value = {};
  myBrewLogsSignal.value = [];
};
