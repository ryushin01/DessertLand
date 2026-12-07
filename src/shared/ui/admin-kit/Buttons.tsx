// Next.js의 Link: 페이지 전체를 새로 받지 않고 빠르게 이동하는 링크입니다.
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

import styles from "./admin-kit.module.css";

// 일반 버튼 속성에 children(버튼 안의 내용)을 꼭 받도록 더한 타입입니다.
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode };

/** 주 동작: 밑줄 글자 버튼(원본 "Send"). */
// type의 기본값을 "button"으로 둡니다. <form> 안에서 실수로 제출되지 않게 하기 위함입니다. 나머지 속성은 ...props로 그대로 넘깁니다.
export function TextButton({ children, className, type = "button", ...props }: ButtonProps) {
  return (
    // 기본 스타일 클래스에 호출한 쪽이 준 className을 이어 붙입니다.
    <button type={type} className={`${styles.textButton} ${className ?? ""}`} {...props}>
      {children}
    </button>
  );
}

/** 밑줄 글자 링크. */
export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    // 이동은 <a>의 일이라 버튼이 아니라 Link를 씁니다(접근성: 이동=링크, 동작=버튼).
    <Link href={href} className={styles.textButton}>
      {children}
    </Link>
  );
}

/** 확정·위험 동작: 검은 알약 버튼. ghost는 테두리만. */
export function PillButton({
  children,
  className,
  type = "button",
  // ghost가 true면 속이 빈 테두리 버튼 모양이 됩니다.
  ghost = false,
  ...props
}: ButtonProps & { ghost?: boolean }) {
  return (
    <button
      type={type}
      // ghost일 때만 테두리 전용 클래스를 더합니다.
      className={`${styles.pillButton} ${ghost ? styles.pillButtonGhost : ""} ${className ?? ""}`}
      {...props}
    >
      {children}
    </button>
  );
}

/** 알약 모양 링크. */
export function PillLink({
  href,
  children,
  ghost = false,
}: {
  href: string;
  children: ReactNode;
  ghost?: boolean;
}) {
  return (
    <Link href={href} className={`${styles.pillButton} ${ghost ? styles.pillButtonGhost : ""}`}>
      {children}
    </Link>
  );
}
