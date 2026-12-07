// 상태·이벤트를 쓰는 브라우저 컴포넌트라는 표시입니다.
"use client";

import { css } from "styled-system/css";

import { Icon } from "../icon";

// 전체 틀: 버튼 − 숫자 − 버튼을 가로로 나란히 두고 테두리를 두릅니다.
const root = css({
  display: "inline-flex",
  alignItems: "center",
  border: "1px solid {colors.cocoa.700}",
  borderRadius: "0",
});

// − · + 버튼 모양. 44×44px로 조작 크기 권장 기준을 지킵니다.
const control = css({
  width: "44px",
  height: "44px",
  // grid + placeItems: 안의 아이콘을 가운데에 놓는 가장 짧은 방법
  display: "grid",
  placeItems: "center",
  borderRadius: "0",
  cursor: "pointer",
  transition: "background 0.2s",
  _hover: { background: "cocoa.800" },
  // 한계(최소·최대)에 닿으면 흐리게 하고 누를 수 없음을 보여 줍니다
  _disabled: { opacity: 0.5, cursor: "not-allowed" },
});

// 가운데 숫자: 최소 폭을 두고 가운데 정렬. tabular-nums는 숫자 폭을 같게 해 값이 바뀌어도 흔들리지 않게 합니다.
const value = css({ minWidth: "2.4ch", textAlign: "center", fontVariantNumeric: "tabular-nums" });

type QuantityStepperProps = {
  value: number;
  min?: number;
  max: number;
  // 수량이 바뀌면 새 값을 부모에게 알립니다(부모가 값을 들고 있는 "제어 컴포넌트"입니다)
  onChange: (next: number) => void;
  // 묶음 전체의 이름(예: "수량"), 그리고 각 버튼의 이름. 언어별 번역 글을 받습니다.
  label: string;
  decreaseLabel: string;
  increaseLabel: string;
};

export function QuantityStepper({
  // 위의 css 변수 `value`와 이름이 겹쳐서, 받은 value를 current라는 이름으로 바꿔 씁니다.
  value: current,
  min = 1,
  max,
  onChange,
  label,
  decreaseLabel,
  increaseLabel,
}: QuantityStepperProps) {
  return (
    // role="group" + aria-label: 세 요소를 하나의 "수량 조절" 묶음으로 읽어 줍니다
    <div role="group" aria-label={label} className={root}>
      <button
        type="button"
        className={control}
        // 아이콘만 있는 버튼이라 이름을 aria-label로 줍니다
        aria-label={decreaseLabel}
        disabled={current <= min}
        onClick={() => onChange(current - 1)}
      >
        <Icon name="minus" />
      </button>
      {/* output은 암시적으로 role="status"(polite)라 aria-live를 다시 쓰지 않습니다. */}
      <output className={value}>{current}</output>
      <button
        type="button"
        className={control}
        aria-label={increaseLabel}
        disabled={current >= max}
        onClick={() => onChange(current + 1)}
      >
        <Icon name="plus" />
      </button>
    </div>
  );
}
