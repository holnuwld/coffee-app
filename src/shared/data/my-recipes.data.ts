export interface IMyPourStep {
  /** Start offset in seconds from timer start. */
  time: number;
  /** Duration of this phase in seconds (0 for the final completion step). */
  duration: number;
  label: string;
  /** Cumulative target weight in grams. */
  target: number;
  /** Added water amount for this step in grams. */
  delta: number;
  note: string;
}

export type MyRecipeDripperTag = "V60" | "Orea" | "네오" | "UFO" | "오리가미" | "플랫바텀";

export interface IMyBrewRecipe {
  id: string;
  title: string;
  author: string;
  dripperTag: MyRecipeDripperTag;
  dose: number;
  water: number;
  temp: string;
  defaultTemp: number;
  totalTime: number;
  steps: IMyPourStep[];
}

export interface IGrinderSpec {
  id: string;
  name: string;
  steps: string[];
  defaultIndex: number;
  unit: string;
  showClickIndex: boolean;
}

export type GrindNextDirection = "finer" | "keep" | "coarser";

export interface IGrindNextOption {
  id: GrindNextDirection;
  label: string;
  badge: string;
}

export interface IBrewSetupDraft {
  bean: string;
  waterTemp: number;
  grinderId: string;
  grindIndex: number;
  dripper: string;
  filter: string;
}

export interface IMyBrewLog {
  id: string;
  recipeId: string;
  recipeTitle: string;
  bean: string;
  waterTemp: number;
  grinderId: string;
  grinderName: string;
  grindDisplay: string;
  dripper: string;
  filter: string;
  finalWeight: number;
  actualDose?: number;
  elapsedSec: number;
  grindNext: GrindNextDirection;
  tags: string[];
  rating: number;
  note: string;
  createdAt: number;
}

/** Fellow Ode 1 (SSP MPv2) discrete 31-step scale: 1, 1.3, 1.6, 2, ..., 6, 6.3, 6.6, 7, ..., 10.6, 11 (index 18 = "7"). */
export const ODE_SSP_STEPS: string[] = (() => {
  const steps: string[] = [];
  for (let i = 1; i <= 10; i++) {
    steps.push(String(i), `${i}.3`, `${i}.6`);
  }
  steps.push("11");
  return steps;
})();

export const GRINDERS: IGrinderSpec[] = [
  {
    id: "ode1-ssp",
    name: "펠로우 오드1 (SSP MPv2)",
    steps: ODE_SSP_STEPS,
    defaultIndex: 18,
    unit: "",
    showClickIndex: false,
  },
  {
    id: "c40-tiger",
    name: "코만단테 C40 랩시리즈 타이거샤크",
    steps: Array.from({ length: 35 }, (_, i) => String(i + 1)),
    defaultIndex: 24,
    unit: "클릭",
    showClickIndex: false,
  },
  {
    id: "c40-mk3",
    name: "코만단테 Mk3 니트로블레이드",
    steps: Array.from({ length: 35 }, (_, i) => String(i + 1)),
    defaultIndex: 24,
    unit: "클릭",
    showClickIndex: false,
  },
  {
    id: "femobook-a2",
    name: "페모북 A2",
    steps: Array.from({ length: 80 }, (_, i) => String(i + 1)),
    defaultIndex: 43,
    unit: "클릭",
    showClickIndex: false,
  },
];

export const DEFAULT_BEANS: string[] = ["에티오피아 워시드", "콜롬비아 게이샤", "케냐 AA"];
export const DEFAULT_DRIPPERS: string[] = ["하리오 네오", "V60", "스위치", "베이비O"];
export const DEFAULT_FILTERS: string[] = [
  "T-90",
  "언필터",
  "칼리터155",
  "시바리스트",
  "하이플럭스155",
];
export const TEMP_PRESETS: number[] = [88, 90, 92, 93, 94, 96];

export const GRIND_NEXT_OPTIONS: IGrindNextOption[] = [
  { id: "finer", label: "← 다음엔 가늘게", badge: "다음: 가늘게" },
  { id: "keep", label: "✓ 분쇄도 유지", badge: "분쇄도 유지" },
  { id: "coarser", label: "다음엔 굵게 →", badge: "다음: 굵게" },
];

export const TASTE_TAGS: string[] = [
  "단맛 좋음",
  "클린함",
  "산미 화사",
  "밸런스",
  "조금 연함",
  "조금 씀/떫음",
];

export const MY_RECIPES: IMyBrewRecipe[] = [
  {
    id: "lance-double-bloom-15g",
    title: "랜스 더블블룸 15g",
    author: "Lance Hedrick",
    dripperTag: "V60",
    dose: 15,
    water: 250,
    temp: "93–96°C",
    defaultTemp: 94,
    totalTime: 150,
    steps: [
      { time: 0, duration: 30, label: "1차 블룸", target: 50, delta: 50, note: "원두 전체가 고르게 젖도록 주입" },
      { time: 30, duration: 30, label: "2차 블룸", target: 100, delta: 50, note: "잔류 가스 배출을 위해 50g 추가" },
      { time: 60, duration: 90, label: "메인 푸어", target: 250, delta: 150, note: "일정한 속도로 250g까지 주입 후 스월링" },
      { time: 150, duration: 0, label: "추출 완료", target: 250, delta: 0, note: "드리퍼 제거 후 서빙" },
    ],
  },
  {
    id: "jung-insung-specialty-18g",
    title: "정인성 기본 스페셜티 18g",
    author: "정인성",
    dripperTag: "V60",
    dose: 18,
    water: 220,
    temp: "90°C+",
    defaultTemp: 92,
    totalTime: 160,
    steps: [
      { time: 0, duration: 40, label: "뜸 들이기", target: 40, delta: 40, note: "40g 주입 후 대기" },
      { time: 40, duration: 30, label: "1차 추출", target: 100, delta: 60, note: "60g 추가 주입 (누적 100g)" },
      { time: 70, duration: 30, label: "2차 추출", target: 160, delta: 60, note: "60g 추가 주입 (누적 160g)" },
      { time: 100, duration: 60, label: "3차 추출", target: 220, delta: 60, note: "누적 220g 후 2:30~2:50 배수" },
      { time: 160, duration: 0, label: "가수 & 서빙", target: 220, delta: 0, note: "뜨거운 물 60~80g 취향껏 추가" },
    ],
  },
  {
    id: "sey-babyo-double-bloom-15g",
    title: "SEY 베이비오 더블블룸 15g",
    author: "SEY / Baby O",
    dripperTag: "Orea",
    dose: 15,
    water: 250,
    temp: "92–94°C",
    defaultTemp: 93,
    totalTime: 165,
    steps: [
      { time: 0, duration: 30, label: "1차 블룸", target: 50, delta: 50, note: "50g 주입 후 가볍게 스월링" },
      { time: 30, duration: 30, label: "2차 블룸", target: 100, delta: 50, note: "50g 추가 주입 (누적 100g)" },
      { time: 60, duration: 105, label: "메인 푸어", target: 250, delta: 150, note: "150g 부드럽게 주입 후 드로우다운" },
      { time: 165, duration: 0, label: "추출 완료", target: 250, delta: 0, note: "드리퍼 제거 후 서빙" },
    ],
  },
  {
    id: "kasuya-4-6-20g",
    title: "테츠 카스야 4:6 20g",
    author: "Tetsu Kasuya",
    dripperTag: "V60",
    dose: 20,
    water: 300,
    temp: "90–93°C",
    defaultTemp: 92,
    totalTime: 210,
    steps: [
      { time: 0, duration: 45, label: "1차 푸어", target: 50, delta: 50, note: "단맛 강조 50g (산미 강조는 70g)" },
      { time: 45, duration: 45, label: "2차 푸어", target: 120, delta: 70, note: "첫 40% 밸런스 구간 완료" },
      { time: 90, duration: 45, label: "3차 푸어", target: 180, delta: 60, note: "농도 조절 구간 시작" },
      { time: 135, duration: 45, label: "4차 푸어", target: 240, delta: 60, note: "60g 추가 주입" },
      { time: 180, duration: 30, label: "5차 푸어", target: 300, delta: 60, note: "최종 300g까지 주입 후 완전 배수" },
      { time: 210, duration: 0, label: "추출 완료", target: 300, delta: 0, note: "3:30 전후 마무리" },
    ],
  },
  {
    id: "orea-clarimento-15g",
    title: "오레아 클라리멘토 15g",
    author: "Clarimento",
    dripperTag: "Orea",
    dose: 15,
    water: 240,
    temp: "92–93°C",
    defaultTemp: 93,
    totalTime: 150,
    steps: [
      { time: 0, duration: 30, label: "뜸 들이기", target: 45, delta: 45, note: "45g 주입, 베드 평탄화" },
      { time: 30, duration: 30, label: "1차 푸어", target: 120, delta: 75, note: "부드럽게 원을 그리며 75g 추가" },
      { time: 60, duration: 30, label: "2차 푸어", target: 180, delta: 60, note: "60g 추가 주입 (누적 180g)" },
      { time: 90, duration: 60, label: "마무리 푸어", target: 240, delta: 60, note: "240g까지 주입 후 배수" },
      { time: 150, duration: 0, label: "추출 완료", target: 240, delta: 0, note: "드리퍼 제거 후 서빙" },
    ],
  },
  {
    id: "yongcham-light-roast-15g",
    title: "용챔 라이트로스트 15g",
    author: "용챔 (정형용)",
    dripperTag: "V60",
    dose: 15,
    water: 230,
    temp: "92–93°C",
    defaultTemp: 93,
    totalTime: 165,
    steps: [
      { time: 0, duration: 40, label: "뜸 들이기", target: 40, delta: 40, note: "40g 주입 후 40초 대기" },
      { time: 40, duration: 35, label: "1차 푸어", target: 110, delta: 70, note: "70g 굵고 빠르게 주입" },
      { time: 75, duration: 30, label: "2차 푸어", target: 190, delta: 80, note: "80g 굵고 빠르게 주입" },
      { time: 105, duration: 60, label: "3차 푸어", target: 230, delta: 40, note: "누적 230g 후 배수" },
      { time: 165, duration: 0, label: "희석 & 서빙", target: 230, delta: 0, note: "기호에 따라 물 10g 추가 희석" },
    ],
  },
  {
    id: "jung-insung-neo-15g",
    title: "정인성 네오 15g",
    author: "정인성",
    dripperTag: "네오",
    dose: 15,
    water: 225,
    temp: "92–96°C",
    defaultTemp: 94,
    totalTime: 160,
    steps: [
      { time: 0, duration: 40, label: "뜸 들이기", target: 40, delta: 40, note: "40g 주입 후 대기" },
      { time: 40, duration: 40, label: "1차 푸어", target: 120, delta: 80, note: "80g 추가 주입 (누적 120g)" },
      { time: 80, duration: 80, label: "2차 푸어", target: 225, delta: 105, note: "105g 주입 후 2:40 내외 분리" },
      { time: 160, duration: 0, label: "추출 완료", target: 225, delta: 0, note: "드리퍼 분리 후 서빙" },
    ],
  },
  {
    id: "ufo-official-type-a",
    title: "UFO 공식 A필터",
    author: "UFO Coffee Tools",
    dripperTag: "UFO",
    dose: 13.5,
    water: 225,
    temp: "92–93°C",
    defaultTemp: 92,
    totalTime: 180,
    steps: [
      { time: 0, duration: 30, label: "1차 푸어 (블룸)", target: 45, delta: 45, note: "부드럽게 원을 그리며 45g 주입" },
      { time: 30, duration: 30, label: "2차 푸어", target: 90, delta: 45, note: "일정한 원형 푸어로 90g까지 주입" },
      { time: 60, duration: 30, label: "3차 푸어", target: 135, delta: 45, note: "원형 푸어로 135g까지 주입" },
      { time: 90, duration: 30, label: "4차 푸어 (센터)", target: 180, delta: 45, note: "미분 교반을 줄이기 위해 중앙 직선 주수로 180g" },
      { time: 120, duration: 60, label: "5차 푸어 (센터)", target: 225, delta: 45, note: "중앙 직선 주수로 225g까지 마무리 후 배수" },
      { time: 180, duration: 0, label: "추출 완료", target: 225, delta: 0, note: "3:00~3:30 전후 드로우다운 완료" },
    ],
  },
  {
    id: "flat-bottom-12g",
    title: "플랫바텀 12g",
    author: "Flat-Bottom Standard",
    dripperTag: "플랫바텀",
    dose: 12,
    water: 200,
    temp: "92–93°C",
    defaultTemp: 92,
    totalTime: 150,
    steps: [
      { time: 0, duration: 35, label: "뜸 들이기", target: 35, delta: 35, note: "35g 고르게 적신 뒤 35초 뜸" },
      { time: 35, duration: 35, label: "1차 푸어", target: 90, delta: 55, note: "나선형으로 90g까지 부드럽게 주입" },
      { time: 70, duration: 35, label: "2차 푸어", target: 160, delta: 70, note: "일정한 수위를 유지하며 160g까지 주입" },
      { time: 105, duration: 45, label: "3차 푸어", target: 200, delta: 40, note: "최종 200g까지 주입 후 깔끔하게 배수" },
      { time: 150, duration: 0, label: "추출 완료", target: 200, delta: 0, note: "2:30 전후 드리퍼 제거 후 서빙" },
    ],
  },
  {
    id: "ufo-official-type-f-15g",
    title: "UFO 공식 F필터 15g",
    author: "UFO Coffee Tools",
    dripperTag: "UFO",
    dose: 15,
    water: 250,
    temp: "92°C",
    defaultTemp: 92,
    totalTime: 150,
    steps: [
      { time: 0, duration: 45, label: "뜸 들이기", target: 50, delta: 50, note: "빠른 F필터 기준 1~2클릭 가늘게, 50g 나선형 주입" },
      { time: 45, duration: 35, label: "1차 푸어", target: 150, delta: 100, note: "중앙 위주 부드러운 나선형으로 150g까지 주입" },
      { time: 80, duration: 70, label: "마무리 푸어", target: 250, delta: 100, note: "수위를 고르게 유지하며 250g까지 주입 후 배수" },
      { time: 150, duration: 0, label: "추출 완료", target: 250, delta: 0, note: "2:10~2:40 전후 추출 완료" },
    ],
  },
  {
    id: "origami-air-s-16g",
    title: "오리가미 에어S 16g",
    author: "Origami Standard",
    dripperTag: "오리가미",
    dose: 16,
    water: 240,
    temp: "91–93°C",
    defaultTemp: 92,
    totalTime: 155,
    steps: [
      { time: 0, duration: 30, label: "뜸 들이기", target: 50, delta: 50, note: "50g 나선형으로 고르게 적신 뒤 30초 뜸" },
      { time: 30, duration: 30, label: "1차 푸어", target: 120, delta: 70, note: "나선형 푸어로 70g 추가 (누적 120g)" },
      { time: 60, duration: 30, label: "2차 푸어", target: 180, delta: 60, note: "일정한 유량으로 60g 추가 (누적 180g)" },
      { time: 90, duration: 65, label: "3차 푸어", target: 240, delta: 60, note: "최종 240g까지 주입 후 배수" },
      { time: 155, duration: 0, label: "추출 완료", target: 240, delta: 0, note: "2:30~2:40 전후 드리퍼 제거" },
    ],
  },
  {
    id: "ufo-v3-01-15g",
    title: "UFO V3 01 15g",
    author: "UFO Coffee Tools",
    dripperTag: "UFO",
    dose: 15,
    water: 250,
    temp: "92°C",
    defaultTemp: 92,
    totalTime: 185,
    steps: [
      { time: 0, duration: 60, label: "뜸 들이기", target: 50, delta: 50, note: "낮은 낙차·저유량(7g/s 이하)으로 50g 주입" },
      { time: 60, duration: 30, label: "1차 푸어", target: 100, delta: 50, note: "저교반 원형 푸어로 100g까지 주입" },
      { time: 90, duration: 30, label: "2차 푸어", target: 150, delta: 50, note: "차분한 베드를 유지하며 150g까지 주입" },
      { time: 120, duration: 65, label: "마무리 고교반 푸어", target: 250, delta: 100, note: "50g 넓은 원형 + 50g 중앙 주수로 250g 마무리" },
      { time: 185, duration: 0, label: "추출 완료", target: 250, delta: 0, note: "3:00~3:15 전후 드로우다운 완료" },
    ],
  },
];

export const getGrinderById = (id: string): IGrinderSpec =>
  GRINDERS.find((grinder) => grinder.id === id) ?? GRINDERS[0];

export const formatGrindDisplay = (grinderId: string, grindIndex: number): string => {
  const grinder = getGrinderById(grinderId);
  const clamped = Math.max(0, Math.min(grinder.steps.length - 1, grindIndex));
  const value = grinder.steps[clamped];
  if (grinder.showClickIndex) {
    return `${value} (${clamped + 1}클릭)`;
  }
  return grinder.unit ? `${value}${grinder.unit}` : value;
};

export const getGrindNextOption = (direction: GrindNextDirection): IGrindNextOption =>
  GRIND_NEXT_OPTIONS.find((option) => option.id === direction) ?? GRIND_NEXT_OPTIONS[1];

/**
 * Guards auto-dose capture on Tare so taring an empty dripper/server (e.g. 200g)
 * or tiny scale drift (<5g) is never mistaken for ground coffee.
 */
export const isPlausibleCoffeeDose = (weightGrams: number, recipeDoseGrams: number): boolean => {
  if (!Number.isFinite(weightGrams) || !Number.isFinite(recipeDoseGrams) || recipeDoseGrams <= 0) {
    return false;
  }
  const min = Math.max(5, recipeDoseGrams * 0.6);
  const max = recipeDoseGrams * 1.4;
  return weightGrams >= min && weightGrams <= max;
};

/**
 * Scales total water and step targets/deltas proportionally to `actualDoseGrams / recipe.dose`,
 * keeping cumulative targets and step deltas mathematically consistent.
 */
export const scalePourRecipeForDose = (
  recipe: IMyBrewRecipe,
  actualDoseGrams: number,
): IMyBrewRecipe => {
  const actualDose = Number(actualDoseGrams.toFixed(1));
  if (
    !Number.isFinite(actualDose) ||
    actualDose <= 0 ||
    recipe.dose <= 0 ||
    Math.abs(actualDose - recipe.dose) < 0.05
  ) {
    return recipe;
  }

  const factor = actualDose / recipe.dose;
  let prevTarget = 0;
  const scaledSteps: IMyPourStep[] = recipe.steps.map((step) => {
    const target = Math.round(step.target * factor);
    const delta = step.delta > 0 ? Math.max(0, target - prevTarget) : 0;
    prevTarget = target;
    return { ...step, target, delta };
  });

  return {
    ...recipe,
    dose: actualDose,
    water: Math.round(recipe.water * factor),
    steps: scaledSteps,
  };
};
