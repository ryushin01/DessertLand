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
    const lenis = new Lenis({ lerp: 0.1 });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, [enabled]);

  return null;
}
