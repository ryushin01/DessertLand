// ButtonHTMLAttributes: <button>의 모든 기본 속성 타입. Ref: 요소를 가리키는 ref의 타입입니다.
import type { ButtonHTMLAttributes, Ref } from "react";

import { buttonRecipe } from "./button-recipe";

// 기본 버튼 속성에 모양을 고르는 tone·size, 그리고 ref를 더한 타입입니다.
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  // solid: 채운 버튼, outline: 테두리 버튼
  tone?: "solid" | "outline";
  // md: 기본 크기, sm: 작은 크기
  size?: "md" | "sm";
  // React 19부터는 forwardRef 없이 ref를 일반 속성처럼 받습니다. ...rest에 담겨 <button>까지 전달됩니다.
  ref?: Ref<HTMLButtonElement>;
};

// type의 기본값을 "button"으로 두어 폼 안에서 실수로 제출되는 것을 막습니다.
export function Button({ tone, size, className, type = "button", ...rest }: ButtonProps) {
  // tone·size 조합에 맞는 Panda CSS 클래스 이름을 만듭니다.
  const recipe = buttonRecipe({ tone, size });
  // 호출한 쪽이 className을 줬으면 이어 붙이고, 아니면 레시피 클래스만 씁니다.
  return <button type={type} className={className ? `${recipe} ${className}` : recipe} {...rest} />;
}
