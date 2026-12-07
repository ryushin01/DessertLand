import "./uicons-subset.css";

import type { IconName } from "./icon-names";

// name은 icon-names.ts에 있는 이름만 허용합니다(오타를 타입 검사가 잡아 줍니다).
type IconProps = { name: IconName; className?: string };

/** Flaticon UIcons. 장식용이므로 이름은 부모 요소에서 제공합니다. */
export function Icon({ name, className }: IconProps) {
  // 글꼴 아이콘은 클래스 이름(fi, fi-이름)으로 그려집니다. aria-hidden으로 읽기에서 뺍니다(의미는 부모 버튼의 aria-label 등이 전달).
  return <i aria-hidden="true" className={`fi fi-${name}${className ? ` ${className}` : ""}`} />;
}
