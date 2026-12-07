// 사이트에서 쓰는 아이콘 이름 목록입니다. 새 아이콘을 쓰려면 여기와 uicons-subset.css에 함께 더합니다.
export const ICON_NAMES = [
  "shopping-bag",
  "cross",
  "plus",
  "minus",
  "arrow-right",
  "arrow-down",
  "arrow-up-right",
  "globe",
  "pause",
  "play",
  "trash",
  "check",
  "marker",
] as const;

// 목록의 값 중 하나라는 타입("shopping-bag" | "cross" | ...). 목록을 고치면 자동으로 따라 바뀝니다.
export type IconName = (typeof ICON_NAMES)[number];
