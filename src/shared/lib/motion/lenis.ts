import type Lenis from "lenis";

// 앱 전체에서 하나만 쓰는 Lenis 인스턴스입니다. 아직 만들어지기 전에는 null입니다.
let instance: Lenis | null = null;

export function setLenis(lenis: Lenis | null): void {
  instance = lenis;
}

export function getLenis(): Lenis | null {
  return instance;
}

/** 부드러운 스크롤이 꺼져 있으면 일반 스크롤로 이동합니다. */
export function scrollToY(y: number): void {
  // Lenis가 있으면 0.8초에 걸쳐 부드럽게, 없으면 브라우저 기본 방식으로 바로 이동합니다.
  if (instance) instance.scrollTo(y, { duration: 0.8 });
  else window.scrollTo({ top: y });
}
