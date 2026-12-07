"use client";

import styles from "./AdminCursor.module.css";

const INTERACTIVE = "a, button, input, select, textarea, label, summary, [role='button']";

function followMouse(cursor: HTMLDivElement) {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!fine.matches || reduced.matches) return;
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
    cursor.dataset.visible = "true";
    cursor.dataset.active = String(
      event.target instanceof Element && event.target.closest(INTERACTIVE) !== null,
    );
  };
  const onLeave = () => {
    cursor.dataset.visible = "false";
  };
  const listeners = new AbortController();
  const { signal } = listeners;
  window.addEventListener("pointermove", onMove, { passive: true, signal });
  document.documentElement.addEventListener("pointerleave", onLeave, { signal });
  return () => listeners.abort();
}

/**
 * 마우스를 따라오는 붉은 테두리 원(사용자가 준 레퍼런스 첫 화면 스크린샷의 커서). 장식이라 화면 읽기에서 빼고,
 * 기본 커서와 초점 표시는 그대로 둡니다. 정밀 포인터(마우스)에서만 켜고, 움직임 줄이기 설정이면 끕니다.
 */
export function AdminCursor() {
  return (
    <div ref={followMouse} className={styles.cursor} aria-hidden="true" data-visible="false">
      <span className={styles.ring} />
    </div>
  );
}
