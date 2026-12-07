import type { ReactNode } from "react";

import styles from "./admin-kit.module.css";

// as: 어떤 HTML 태그로 그릴지 고르는 속성입니다(span, h2, p 중 하나). id는 다른 요소가 이 제목을 가리킬 때 씁니다.
type EyebrowProps = { children: ReactNode; as?: "span" | "h2" | "p"; id?: string };

/** 10px 대문자 라벨(자간 0.3em). 구획 제목(h2)으로도 씁니다. */
// `as: Tag`는 받은 값을 Tag라는 이름으로 바꿔 받는 문법입니다. 대문자로 시작해야 JSX에서 태그로 쓸 수 있습니다.
export function Eyebrow({ children, as: Tag = "span", id }: EyebrowProps) {
  return (
    // <Tag>는 "span"이면 <span>, "h2"면 <h2>로 그려집니다.
    <Tag id={id} className={styles.eyebrow}>
      {children}
    </Tag>
  );
}
