import { effect, signal } from "@lit-labs/preact-signals";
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
} from "../data/my-recipes.data";
import { navigateTo } from "../utilities/navigation.utility";
import { tareActiveScale } from "./device-connection.store";
import { persistentSignal } from "./persistent-signal";
import { latestScaleReadingSignal } from "./telemetry.store";

export type PourSessionPhase = "idle" | "armed" | "running" | "stopped";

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

let armedBaseWeight = 0;
let prevWeightGrams = 0;
let brewStartedAtMs = 0;
let elapsedInterval: ReturnType<typeof setInterval> | null = null;

const clearElapsedInterval = (): void => {
  if (elapsedInterval !== null) {
    clearInterval(elapsedInterval);
    elapsedInterval = null;
  }
};

const startPourTimerAt = (nowMs: number, weightGrams: number, flowRate: number): void => {
  if (pourPhaseSignal.peek() === "running") return;
  pourPhaseSignal.value = "running";
  brewStartedAtMs = nowMs;
  pourElapsedSecondsSignal.value = 0;
  pourSamplesSignal.value = [{ t: 0, w: weightGrams, f: Math.max(0, flowRate) }];

  clearElapsedInterval();
  elapsedInterval = setInterval(() => {
    pourElapsedSecondsSignal.value = Math.max(0, Math.floor((Date.now() - brewStartedAtMs) / 1000));
  }, 250);
};

export const startPourTimerManual = (): void => {
  if (!activePourRecipeSignal.value || pourPhaseSignal.value === "running") return;
  const latest = latestScaleReadingSignal.value;
  startPourTimerAt(
    Date.now(),
    latest?.weightGrams ?? 0,
    latest?.flowRateGramsPerSecond ?? 0,
  );
};

/**
 * Pure-ish scale reading processor exported for deterministic unit tests.
 * Handles:
 * 1. Physical Tare detection (weight drops from >= 2g to <= 0.3g) -> arms auto-start,
 *    or resets an accidental bean-drop start within the first 3 seconds.
 * 2. Auto-start on water pour while armed (>= 1.5g delta, or flow >= 1.0 g/s with >= 1.0g delta).
 * 3. Chart sample recording while running.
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
  prevWeightGrams = weightGrams;

  // Detect physical Tare on the scale (e.g. after adding coffee grounds)
  if (prev >= 2.0 && Math.abs(weightGrams) <= 0.3) {
    if (phase === "idle") {
      pourPhaseSignal.value = "armed";
      armedBaseWeight = 0;
      return;
    }
    if (phase === "running" && pourElapsedSecondsSignal.peek() <= 3) {
      clearElapsedInterval();
      pourPhaseSignal.value = "armed";
      armedBaseWeight = 0;
      pourElapsedSecondsSignal.value = 0;
      pourSamplesSignal.value = [];
      return;
    }
  }

  if (pourPhaseSignal.peek() === "armed") {
    const delta = weightGrams - armedBaseWeight;
    if (delta >= 1.5 || (flowRate >= 1.0 && delta >= 1.0)) {
      startPourTimerAt(nowMs, weightGrams, flowRate);
      return;
    }
  }

  if (pourPhaseSignal.peek() === "running") {
    const t = Math.max(0, (nowMs - brewStartedAtMs) / 1000);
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
  pourSamplesSignal.value = [];

  const currentWeight = latestScaleReadingSignal.value?.weightGrams ?? 0;
  prevWeightGrams = currentWeight;
  if (Math.abs(currentWeight) <= 0.5) {
    pourPhaseSignal.value = "armed";
    armedBaseWeight = currentWeight;
  } else {
    pourPhaseSignal.value = "idle";
    armedBaseWeight = 0;
  }

  navigateTo("/timer");
};

export const tareAndArmPour = async (): Promise<void> => {
  await tareActiveScale();
  armedBaseWeight = 0;
  prevWeightGrams = 0;
  if (pourPhaseSignal.value !== "running") {
    pourPhaseSignal.value = "armed";
  }
};

export const resetPourSession = (): void => {
  clearElapsedInterval();
  pourElapsedSecondsSignal.value = 0;
  pourFinalWeightSignal.value = 0;
  pourSamplesSignal.value = [];
  finishSheetOpenSignal.value = false;

  const currentWeight = latestScaleReadingSignal.value?.weightGrams ?? 0;
  prevWeightGrams = currentWeight;
  if (Math.abs(currentWeight) <= 0.5) {
    pourPhaseSignal.value = "armed";
    armedBaseWeight = currentWeight;
  } else {
    pourPhaseSignal.value = "idle";
    armedBaseWeight = 0;
  }
};

export const exitPourSession = (): void => {
  clearElapsedInterval();
  activePourRecipeSignal.value = null;
  activePourSetupSignal.value = null;
  finishSheetOpenSignal.value = false;
  pourPhaseSignal.value = "idle";
  pourElapsedSecondsSignal.value = 0;
  pourFinalWeightSignal.value = 0;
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
  pourPhaseSignal.value = "idle";
  pourElapsedSecondsSignal.value = 0;
  pourFinalWeightSignal.value = 0;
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
  activePourRecipeSignal.value = null;
  activePourSetupSignal.value = null;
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
