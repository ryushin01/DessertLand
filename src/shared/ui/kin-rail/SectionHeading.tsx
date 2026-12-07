import type { ReactNode } from "react";
import { css, cx } from "styled-system/css";

import { ChevronRail } from "./ChevronRail";

// 제목 묶음의 바깥 틀입니다.
const root = css({
  // 꺾쇠 높이를 CSS 변수로 정해 두고(작은 화면 9.5rem, 큰 화면 13rem) 아래 계산에 함께 씁니다.
  "--rail-h": { base: "9.5rem", md: "13rem" },
  // 안의 꺾쇠·기준선을 이 틀 기준으로 배치하려는 설정입니다.
  position: "relative",
  // 왼쪽에 꺾쇠가 들어갈 자리를 비워 둡니다
  paddingInlineStart: { base: "3.6rem", md: "6.4rem" },
  // 꺾쇠의 아래쪽 꼬리와 '아래로' 안내가 들어갈 자리
  // 1 - RAIL_NODE_RATIO(118/210) = 0.4381. Panda는 정적으로 읽으므로 숫자로 적습니다.
  marginBlockEnd: "calc(var(--rail-h) * 0.4381 + 12px)",
});

// 꺾쇠를 왼쪽에 띄워 놓는 상자입니다.
const railBox = css({
  position: "absolute",
  insetInlineStart: { base: "2px", md: "10px" },
  // 음수로 아래 끝을 내려, 꺾쇠의 마디가 제목 묶음 맨 아래의 기준선과 만나게 합니다
  insetBlockEnd: "calc(var(--rail-h) * -0.4381)",
});

// 화면 너비 전체를 가로지르는 가는 기준선(레퍼런스의 수평선). 꺾쇠 마디를 지납니다.
// 제목 묶음이 화면 어디에 있든 양 끝까지 닿도록 넉넉히 길게 둡니다. 감싸는 요소(화면 너비)에 overflow-x: clip을 줘야 문서가 넘치지 않습니다.
const line = css({
  position: "absolute",
  insetBlockEnd: "0",
  // 화면 폭의 3배 길이 선을 왼쪽으로 1배만큼 당겨 놓아, 어디서든 양쪽 끝까지 닿게 합니다
  insetInlineStart: "-100vw",
  width: "300vw",
  height: "1px",
  // 반투명 흰색
  background: "rgba(255, 255, 255, 0.5)",
  // 선이 퍼져 나가는 애니메이션의 기준점(꺾쇠 마디 위치쯤)
  transformOrigin: "66.67% 50%",
  animation: "lineIn 1.2s {easings.silk} both",
  pointerEvents: "none",
  _motionOff: { animation: "none" },
  // 제목 묶음 너비까지만 긋는 경우(상품 상세처럼 사진 옆에 있을 때)
  "&[data-contained]": { insetInlineStart: "0", width: "100%", transformOrigin: "0 50%" },
});

// "Section — 01" 같은 작은 번호 글자입니다.
const label = css({
  display: "block",
  fontFamily: "body",
  fontSize: "0.75rem",
  letterSpacing: "0.25em",
  textTransform: "uppercase",
  color: "muted",
  marginBlockEnd: "10px",
});

// 제목이 들어가는 본문 칸. 기준선과 너무 붙지 않게 아래 여백을 줍니다.
const body = css({ paddingBlockEnd: { base: "10px", md: "14px" } });

type SectionHeadingProps = {
  /** 레퍼런스의 'SECTION — 01'처럼 왼쪽 위에 붙는 번호 */
  index: number;
  children: ReactNode;
  /** 기준선 아래, 꺾쇠 꼬리 옆에 두는 내용(예: '아래로 스크롤' 안내) */
  after?: ReactNode;
  /** 기준선을 화면 끝까지 그을지(bleed, 기본) 제목 묶음 너비까지만 그을지(contained) */
  line?: "bleed" | "contained";
  className?: string;
};

/** 왼쪽의 하얀 꺾쇠와 가로 기준선, 섹션 번호를 붙인 제목 묶음입니다. */
export function SectionHeading({
  index,
  children,
  after,
  // `line`은 위에서 만든 css 변수 이름과 겹쳐서, 받은 값을 lineMode라는 이름으로 바꿔 씁니다.
  line: lineMode = "bleed",
  className,
}: SectionHeadingProps) {
  return (
    <div className={cx(root, className)}>
      <span className={railBox}>
        <ChevronRail />
      </span>
      <div className={body}>
        {/* 번호는 장식이라 읽기에서 빼고, 영어 글자라 lang="en"으로 발음 언어를 알립니다 */}
        <span className={label} aria-hidden="true" lang="en">
          {/* padStart(2, "0"): 한 자리 숫자 앞에 0을 붙여 두 자리로 맞춥니다(1 → "01") */}
          Section — {String(index).padStart(2, "0")}
        </span>
        {children}
      </div>
      {/* 가로 기준선. contained일 때만 data-contained 속성이 붙어 위의 CSS 예외가 적용됩니다 */}
      <span
        aria-hidden="true"
        className={line}
        data-contained={lineMode === "contained" ? "" : undefined}
      />
      {/* 기준선 아래에 둘 내용이 있을 때만 그립니다 */}
      {after ? <div className={afterBox}>{after}</div> : null}
    </div>
  );
}

// 기준선 바로 아래(+18px), 꺾쇠 꼬리 오른쪽에 놓이는 상자입니다.
const afterBox = css({
  position: "absolute",
  insetBlockStart: "calc(100% + 18px)",
  insetInlineStart: { base: "3.6rem", md: "6.4rem" },
});
