"use client";

import { css } from "styled-system/css";

import { gsap } from "@/shared/lib/gsap";
import { MEDIA, useMediaQuery, useMotionEnabled } from "@/shared/lib/motion";

const canvas = css({
  position: "fixed",
  inset: 0,
  zIndex: 80,
  pointerEvents: "none",
});
const dot = css({
  position: "fixed",
  insetBlockStart: 0,
  insetInlineStart: 0,
  zIndex: 82,
  width: "8px",
  height: "8px",
  marginBlockStart: "-4px",
  marginInlineStart: "-4px",
  borderRadius: "999px",
  background: "cream",
  pointerEvents: "none",
  mixBlendMode: "difference",
});
const ring = css({
  position: "fixed",
  insetBlockStart: 0,
  insetInlineStart: 0,
  zIndex: 81,
  width: "44px",
  height: "44px",
  marginBlockStart: "-22px",
  marginInlineStart: "-22px",
  display: "grid",
  placeItems: "center",
  borderRadius: "999px",
  border: "1px solid {colors.cream}",
  color: "cocoa.950",
  fontSize: "0.2rem",
  pointerEvents: "none",
  overflow: "hidden",
  whiteSpace: "nowrap",
});

// 마우스 뒤로 흩날리는 스프링클(알록달록한 토핑) 색입니다.
const COLORS = ["#ff3e50", "#e41313", "#ffffff", "#a1f3fb", "#8fa2ff", "#ffffff"];

type Sprinkle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  spin: number;
  color: string;
  life: number;
};

// ref 콜백: 요소가 화면에 붙을 때 실행되고, 돌려준 함수는 요소가 사라질 때 정리용으로 실행됩니다(React 19).
function mountCursor(host: HTMLDivElement) {
  const canvasEl = host.querySelector("canvas");
  const dotEl = host.querySelector<HTMLElement>("[data-dot]");
  const ringEl = host.querySelector<HTMLElement>("[data-ring]");
  const labelEl = host.querySelector<HTMLElement>("[data-label]");
  const context = canvasEl?.getContext("2d");
  if (!canvasEl || !dotEl || !ringEl || !labelEl || !context) return;

  document.documentElement.dataset.customCursor = "on";
  // 고해상도 화면에서 캔버스를 선명하게 그리되, 성능을 위해 배율은 2까지만 씁니다.
  const dpr = Math.min(window.devicePixelRatio, 2);
  const resize = () => {
    canvasEl.width = window.innerWidth * dpr;
    canvasEl.height = window.innerHeight * dpr;
  };
  resize();

  gsap.set([dotEl, ringEl], { x: -100, y: -100 });
  // 마우스 위치가 자주 바뀔 때 쓰는 빠른 애니메이션 도구입니다. 링은 0.45초 늦게 따라와 부드러운 꼬리 느낌을 줍니다.
  const ringX = gsap.quickTo(ringEl, "x", { duration: 0.45, ease: "power3" });
  const ringY = gsap.quickTo(ringEl, "y", { duration: 0.45, ease: "power3" });
  // 점은 지연 없이 즉시 마우스 위치에 놓습니다.
  const dotX = gsap.quickSetter(dotEl, "x", "px");
  const dotY = gsap.quickSetter(dotEl, "y", "px");

  const sprinkles: Sprinkle[] = [];
  let lastX = 0;
  let lastY = 0;
  let magnet: HTMLElement | null = null;

  const onMove = (event: PointerEvent) => {
    const { clientX: x, clientY: y } = event;
    dotX(x);
    dotY(y);
    ringX(x);
    ringY(y);

    const distance = Math.hypot(x - lastX, y - lastY);
    // 14px 이상 움직였을 때만 스프링클을 하나 만들고, 화면에 동시에 120개를 넘지 않게 합니다.
    if (distance > 14 && sprinkles.length < 120) {
      lastX = x;
      lastY = y;
      const color = COLORS[Math.floor(Math.random() * COLORS.length)] ?? "#ffffff";
      sprinkles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 2.4,
        vy: -1 - Math.random() * 1.6,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.3,
        color,
        life: 1,
      });
    }

    const target = event.target instanceof Element ? event.target : null;
    // 마우스 아래 요소(또는 그 조상)에 data-cursor 글이 있으면 링 안에 그 글을 보여 줍니다.
    const cursorHost = target?.closest<HTMLElement>("[data-cursor]");
    const label = cursorHost?.dataset.cursor ?? "";
    if (labelEl.textContent !== label) labelEl.textContent = label;
    const interactive = target?.closest("a, button, summary, label, input");
    gsap.to(ringEl, {
      scale: label ? 2.4 : interactive ? 1.5 : 1,
      backgroundColor: label ? "#ffffff" : "rgba(255, 255, 255, 0)",
      duration: 0.35,
      overwrite: "auto",
    });
    gsap.to(labelEl, { fontSize: label ? 5.4 : 0, duration: 0.2, overwrite: "auto" });

    // data-magnetic 요소 위에서는 버튼이 마우스 쪽으로 살짝 끌려오는 자석 효과를 줍니다.
    const nextMagnet = target?.closest<HTMLElement>("[data-magnetic]") ?? null;
    if (magnet && magnet !== nextMagnet) {
      gsap.to(magnet, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" });
    }
    magnet = nextMagnet;
    if (magnet) {
      const rect = magnet.getBoundingClientRect();
      gsap.to(magnet, {
        x: (x - rect.left - rect.width / 2) * 0.3,
        y: (y - rect.top - rect.height / 2) * 0.4,
        duration: 0.4,
        overwrite: "auto",
      });
    }
  };

  const draw = () => {
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let index = sprinkles.length - 1; index >= 0; index -= 1) {
      const sprinkle = sprinkles[index];
      if (!sprinkle) continue;
      // 중력: 위로 튀어 오른 뒤 점점 아래로 떨어지게 속도에 조금씩 더합니다.
      sprinkle.vy += 0.09;
      sprinkle.x += sprinkle.vx;
      sprinkle.y += sprinkle.vy;
      sprinkle.rotation += sprinkle.spin;
      // 수명이 줄어 0이 되면 목록에서 지웁니다. 거꾸로 순회해야 지워도 순서가 꼬이지 않습니다.
      sprinkle.life -= 0.016;
      if (sprinkle.life <= 0) {
        sprinkles.splice(index, 1);
        continue;
      }
      context.save();
      context.globalAlpha = Math.min(1, sprinkle.life * 1.6);
      context.translate(sprinkle.x, sprinkle.y);
      context.rotate(sprinkle.rotation);
      context.fillStyle = sprinkle.color;
      context.beginPath();
      context.roundRect(-6, -2, 12, 4, 2);
      context.fill();
      context.restore();
    }
  };

  const listeners = new AbortController();
  // 리스너 정리는 AbortController 하나로 합니다(abort하면 signal을 준 리스너가 모두 해제됨). passive는 스크롤 성능을 해치지 않는다는 표시입니다.
  window.addEventListener("pointermove", onMove, { passive: true, signal: listeners.signal });
  window.addEventListener("resize", resize, { signal: listeners.signal });
  // GSAP의 프레임 루프에 그리기 함수를 올려, 화면 갱신 주기에 맞춰 스프링클을 그립니다.
  gsap.ticker.add(draw);

  return () => {
    delete document.documentElement.dataset.customCursor;
    listeners.abort();
    gsap.ticker.remove(draw);
    if (magnet) gsap.set(magnet, { x: 0, y: 0 });
    gsap.killTweensOf([ringEl, labelEl]);
  };
}

/** 마우스를 따라오는 링과 흩날리는 스프링클입니다. 정밀 포인터에서만 동작합니다. */
export function CustomCursor() {
  const motion = useMotionEnabled();
  const fine = useMediaQuery(MEDIA.finePointer);
  // 움직임이 꺼져 있거나 마우스가 아닌 기기(터치)에서는 아무것도 그리지 않습니다.
  if (!motion || !fine) return null;

  return (
    <div ref={mountCursor} aria-hidden="true">
      <canvas className={canvas} />
      <div data-ring className={ring}>
        <span data-label />
      </div>
      <div data-dot className={dot} />
    </div>
  );
}
