"use client";

import Lenis from "lenis";
import { useEffect, useRef } from "react";

import { usePathname } from "@/shared/i18n";
import { getLenis, setLenis, useMotionEnabled } from "@/shared/lib/motion";
import { ScrollTrigger, gsap } from "@/shared/lib/gsap";

/** Lenis와 ScrollTrigger를 한 박자로 맞춥니다. */
export function SmoothScroll() {
  const enabled = useMotionEnabled();
  const pathname = usePathname();
  // 첫 렌더에서는 맨 위로 이동하지 않도록(이미 맨 위) 구분하는 표시입니다.
  const first = useRef(true);

  // 페이지를 옮기면(주소의 경로가 바뀌면) 맨 위에서 시작합니다. 부드러운 스크롤(Lenis)은 자기 위치를 따로 기억해
  // 브라우저·Next의 맨 위 이동을 되돌리므로 Lenis에게도 바로 알립니다. 언어만 바꾸는 이동은 경로가 같아 제외됩니다.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!enabled) return;
    // lerp: 스크롤 목표를 따라가는 부드러움 정도(작을수록 더 천천히 미끄러짐).
    const lenis = new Lenis({ lerp: 0.1 });
    setLenis(lenis);
    // Lenis가 스크롤할 때마다 ScrollTrigger(스크롤 연동 애니메이션)에 알려 위치를 맞춥니다.
    lenis.on("scroll", ScrollTrigger.update);
    // GSAP의 시계(초)를 Lenis가 쓰는 밀리초로 바꿔 한 프레임 루프로 함께 돌립니다.
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    // GSAP이 끊김을 보정하며 시간을 건너뛰지 않게 합니다(Lenis와 박자가 어긋나는 것 방지).
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, [enabled]);

  return null;
}
