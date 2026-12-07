import { css } from "styled-system/css";

// 글자와 화살표를 세로로 쌓은 안내 덩어리
const cue = css({
  display: "inline-flex",
  flexDirection: "column",
  gap: "12px",
  fontSize: "0.75rem",
  lineHeight: "1.5",
  letterSpacing: "0.25em",
  textTransform: "uppercase",
  // 글이 길어지면 7글자 폭 정도에서 줄바꿈합니다
  maxWidth: "7em",
  // 언어별 줄바꿈 규칙(CSS 변수)
  wordBreak: "var(--word-break)",
});

// 붉은 세로선 끝의 꺾인 화살촉
const arrow = css({
  position: "relative",
  display: "block",
  // 1px 폭의 길쭉한 세로선
  width: "1px",
  height: "3.9em",
  background: "signal",
  // _after: 세로선 아래 끝에 덧붙는 짧은 선입니다
  _after: {
    content: '""',
    position: "absolute",
    insetBlockEnd: "0",
    insetInlineStart: "0",
    width: "1px",
    height: "1em",
    background: "signal",
    // 45도 기울여 "↓"의 화살촉(꺾인 부분) 한쪽을 만듭니다. 선의 아래 끝을 축으로 돕니다.
    transform: "rotate(45deg)",
    transformOrigin: "50% 100%",
  },
  // 위아래로 살짝 떠는 애니메이션("스크롤해 보세요" 힌트)
  animation: "bob 1.6s ease-in-out infinite",
  // 움직임 멈춤·줄이기에서는 끕니다
  _motionOff: { animation: "none" },
});

/** 레퍼런스의 'SCROLL FOR MORE'와 붉은 화살표. 장식 문구라 보조 기술에서는 숨깁니다. */
export function ScrollCue({ label }: { label: string }) {
  return (
    // 순수 장식(스크롤은 누구나 아는 동작)이라 읽기에서 뺍니다
    <span className={cue} aria-hidden="true">
      {label}
      <span className={arrow} />
    </span>
  );
}
