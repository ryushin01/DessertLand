// css: 스타일 객체를 클래스 이름으로 바꿉니다. cx: 여러 클래스 이름을 하나로 합칩니다(빈 값은 무시).
import { css, cx } from "styled-system/css";

/** 꺾쇠에서 가로 기준선이 지나는 마디(원)의 세로 위치 비율(SVG viewBox 높이 210 중 118) */
// 다른 파일(SectionHeading 등)이 기준선 높이를 이 꺾쇠의 마디에 맞출 때 같은 값을 씁니다.
export const RAIL_NODE_RATIO = 118 / 210;

const rail = css({
  display: "block",
  // 높이는 CSS 변수(--rail-h)로 정하고 가로는 비율에 맞춰 자동으로 정합니다
  width: "auto",
  height: "var(--rail-h, 13rem)",
  // 선이 viewBox 밖으로 조금 나가도 잘리지 않게 합니다
  overflow: "visible",
  color: "cream",
  pointerEvents: "none",
  // data-draw 속성이 붙은 선들이 "그려지는" 애니메이션을 받습니다
  "& [data-draw]": {
    // pathLength를 1로 맞췄으니 점선 길이 1 = 선 전체 길이입니다
    strokeDasharray: "1",
    strokeDashoffset: "0",
    animation: "railDraw 1.4s {easings.silk} both",
    _motionOff: { animation: "none" },
  },
  // 선마다 시작 시간을 달리해 위에서 아래로 차례로 그려지게 합니다
  "& [data-draw='2']": { animationDelay: "0.25s" },
  "& [data-draw='3']": { animationDelay: "0.5s" },
});

type ChevronRailProps = { className?: string };

/**
 * 왼쪽의 하얀 꺾쇠. 위쪽 점과 끊긴 세로선, 가로 기준선이 지나는 원형 마디, 오른쪽 아래로 꺾인 사선과 짧은 세로선으로 이뤄집니다.
 * 장식이라 보조 기술에서는 숨깁니다.
 */
export function ChevronRail({ className }: ChevronRailProps) {
  return (
    <svg
      // 장식 그림이라 화면 읽기에서 숨기고, 키보드 초점도 받지 않게 합니다
      aria-hidden="true"
      focusable="false"
      // 그림 내부 좌표계: 가로 64 × 세로 210
      viewBox="0 0 64 210"
      className={cx(rail, className)}
      // 선만 그리는 그림: 안은 비우고, 선 색은 글자색(currentColor)을 따릅니다
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      // 선 끝과 꺾이는 곳을 둥글게
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* 맨 위의 작은 점 */}
      <circle cx="6" cy="4" r="2.6" fill="currentColor" stroke="none" />
      {/* 끊긴 세로선 두 토막(1, 2)과, 마디 아래로 꺾여 내려가는 사선+세로선(3) */}
      <path data-draw="1" pathLength={1} d="M6 16 V40" />
      <path data-draw="2" pathLength={1} d="M6 52 V110" />
      {/* 가로 기준선이 지나는 원형 마디 */}
      <circle cx="6" cy="118" r="6" strokeWidth="2.5" />
      <path data-draw="3" pathLength={1} d="M10.5 122.5 L56 168 V206" />
    </svg>
  );
}
