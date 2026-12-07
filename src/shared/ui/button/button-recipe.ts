// cva: "변형(variant)별 스타일 묶음"을 만드는 Panda CSS 함수입니다. 호출하면 알맞은 클래스 이름을 돌려줍니다.
import { cva } from "styled-system/css";

/** 버튼과 링크가 함께 쓰는 스타일입니다. */
export const buttonRecipe = cva({
  // base: 모든 변형이 공통으로 갖는 스타일
  base: {
    // 아래 ::before(색이 차오르는 판)를 이 버튼 기준으로 배치하려는 설정입니다.
    position: "relative",
    // 글자와 아이콘을 가로로 나란히 놓고 가운데 정렬합니다.
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    // 아이콘과 글자 사이 간격(글자 크기의 0.6배)
    gap: "0.6em",
    // 조작 크기 기준(권장 44px 이상)을 지키는 최소 높이
    minHeight: "48px",
    paddingInline: "1.8em",
    borderRadius: "0",
    // 레퍼런스(KIN)의 버튼: 각진 모서리, 넓은 자간의 대문자
    fontSize: "0.8rem",
    fontWeight: "400",
    letterSpacing: "0.22em",
    textTransform: "uppercase",
    lineHeight: "1.2",
    textAlign: "center",
    cursor: "pointer",
    // 밀려 올라오는 색 판이 버튼 밖으로 삐져나오지 않게 자릅니다.
    overflow: "hidden",
    // 새 쌓임 맥락을 만들어, zIndex -1인 색 판이 버튼 뒤로 사라지지 않고 배경 위에 머물게 합니다.
    isolation: "isolate",
    transition: "color 0.4s, border-color 0.4s, background 0.4s",
    // _before: ::before 가상 요소. 평소엔 아래로 내려가 숨어 있다가 hover하면 차오르는 색 판입니다.
    _before: {
      content: '""',
      position: "absolute",
      inset: "0",
      zIndex: "-1",
      borderRadius: "inherit",
      // 자기 높이만큼(101%) 아래로 내려 보이지 않게 둡니다.
      transform: "translateY(101%)",
      transition: "transform 0.6s {easings.silk}",
    },
    // 마우스를 올리면 판이 제자리(0)로 올라와 색이 차오릅니다.
    _hover: { _before: { transform: "translateY(0)" } },
    // 비활성 상태: 흐리게, 누를 수 없는 커서
    _disabled: { opacity: 0.55, cursor: "not-allowed" },
  },
  // variants: 호출할 때 고를 수 있는 모양 선택지
  variants: {
    tone: {
      // 채운 버튼: 크림색 바탕, hover하면 딸기색이 차오름
      solid: {
        background: "cream",
        color: "cocoa.950",
        _before: { background: "strawberry" },
      },
      // 테두리 버튼: hover하면 크림색이 차오르고 글자색이 어두운 색으로 바뀜
      outline: {
        border: "1px solid {colors.cream}",
        color: "cream",
        _before: { background: "cream" },
        _hover: { color: "cocoa.950" },
      },
    },
    size: {
      // md는 base 그대로
      md: {},
      // sm은 높이·글자·좌우 여백만 줄입니다
      sm: { minHeight: "40px", fontSize: "0.85rem", paddingInline: "1.1em" },
    },
  },
  // 아무것도 고르지 않았을 때의 기본값
  defaultVariants: { tone: "solid", size: "md" },
});
