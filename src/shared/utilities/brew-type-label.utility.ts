const BREW_TYPE_KO_LABELS: Record<string, string> = {
  Aeropress: "에어로프레스",
  "Espresso Shot": "에스프레소",
  Chemex: "케멕스",
  "Cold Brew": "콜드브루",
  V60: "V60",
  "Kalita Wave": "칼리타 웨이브",
  Origami: "오리가미",
  "French Press": "프렌치프레스",
  Drip: "핸드드립",
  "Hario Switch": "하리오 스위치",
  "Clever Dripper": "클레버 드리퍼",
};

/** Returns a natural Korean display label while preserving canonical brew type IDs in state/events. */
export const getBrewTypeKoreanLabel = (type: string): string =>
  BREW_TYPE_KO_LABELS[type] ?? type;
