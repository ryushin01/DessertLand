// CSS Modules 파일을 가져옵니다. 클래스 이름이 이 파일 전용으로 바뀌어 다른 곳과 겹치지 않습니다.
import styles from "./admin-kit.module.css";

/** 어드민 표·안내 등에 직접 붙이는 클래스 이름. */
export const kit = styles;

/** 클래스 이름 잇기(빈 값은 뺌). */
// 인자로 문자열 또는 false/null/undefined를 받아, 진짜 문자열만 남겨 공백으로 이어 붙입니다.
// 예: cx("a", cond && "b") → cond가 거짓이면 "a", 참이면 "a b"
export const cx = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(" ");
