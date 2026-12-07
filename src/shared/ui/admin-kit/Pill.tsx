import type { ReactNode } from "react";

import styles from "./admin-kit.module.css";

// tone: 배지 모양. outline(테두리), solid(검은 채움), dashed(점선) 중 하나입니다.
type PillProps = { children: ReactNode; tone?: "outline" | "solid" | "dashed" };

/** 상태 배지: 높이 30px 알약. 강조 상태는 검은 채움. */
export function Pill({ children, tone = "outline" }: PillProps) {
  // tone에 맞는 추가 클래스를 고릅니다. outline은 기본 모양이라 추가 클래스가 없습니다("").
  const toneClass =
    tone === "solid" ? styles.pillSolid : tone === "dashed" ? styles.pillDashed : "";
  return <span className={`${styles.pill} ${toneClass}`}>{children}</span>;
}
