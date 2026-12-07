"use client";

import { useAtom } from "jotai";
import { useTranslations } from "next-intl";
import { css } from "styled-system/css";

import { motionPausedAtom } from "@/shared/lib/motion";
import { Icon } from "@/shared/ui";

const button = css({
  display: "grid",
  placeItems: "center",
  width: "44px",
  height: "44px",
  borderRadius: "0",
  cursor: "pointer",
  transition: "background 0.2s",
  _hover: { background: "rgba(255, 255, 255, 0.16)" },
});

export function MotionToggle() {
  const t = useTranslations("nav");
  const [paused, setPaused] = useAtom(motionPausedAtom);
  const label = paused ? t("motionPlay") : t("motionPause");
  return (
    <button
      type="button"
      className={button}
      aria-label={label}
      title={label}
      // 움직임 멈춤 설정을 뒤집고 저장소에 남깁니다(KWCAG 6.2.2: 사용자가 움직임을 멈출 수 있어야 함).
      onClick={() => setPaused(!paused)}
    >
      <Icon name={paused ? "play" : "pause"} />
    </button>
  );
}
