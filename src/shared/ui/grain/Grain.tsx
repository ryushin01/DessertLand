// css: Panda CSS의 스타일 함수. 객체로 스타일을 적으면 클래스 이름을 돌려줍니다.
import { css } from "styled-system/css";

// 잡티(노이즈) 무늬를 담은 작은 SVG 그림을 주소 안에 직접 넣은 것입니다(data:). 파일을 따로 받지 않아도 됩니다.
// feTurbulence는 SVG 필터로 거친 무늬(필름 그레인)를 만들어 냅니다.
const NOISE =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const grain = css({
  // 화면 전체 합성은 비용이 커서 정밀 포인터 기기에서만 켭니다.
  display: "none",
  // _fineHover: 마우스처럼 정밀한 포인터일 때만 적용되는 조건입니다(이때만 보이게 함).
  _fineHover: { display: "block" },
  // 스크롤해도 화면에 고정
  position: "fixed",
  // 화면보다 10% 크게 펼쳐 둡니다(움직일 때 가장자리가 비지 않게)
  inset: "-10%",
  zIndex: 90,
  // 클릭·터치가 이 덮개를 통과해 아래 요소에 가도록 합니다
  pointerEvents: "none",
  // 아주 옅게 깔아 질감만 느껴지게 합니다
  opacity: 0.11,
  // 아래 화면과 겹쳐 합성하는 방식(overlay)
  mixBlendMode: "overlay",
  // 0.9초마다 4단계로 끊어 움직이는 반복 애니메이션(필름이 흔들리는 느낌)
  animation: "grain 0.9s steps(4) infinite",
  // 움직임 멈춤·줄이기 설정이면 애니메이션을 끕니다
  _motionOff: { animation: "none" },
});

/** 화면 전체에 깔리는 필름 그레인입니다. */
export function Grain() {
  // 꾸미기용이라 화면 읽기에서 뺍니다(aria-hidden). 배경 그림만 인라인 스타일로 넣습니다.
  return <div aria-hidden="true" className={grain} style={{ backgroundImage: NOISE }} />;
}
