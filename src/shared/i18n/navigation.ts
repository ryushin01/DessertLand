// next-intl이 "현재 언어를 알아서 주소 앞에 붙여 주는" 링크·이동 도구를 만들어 주는 함수입니다.
import { createNavigation } from "next-intl/navigation";

import { routing } from "./routing";

// Link: 언어가 붙는 <a> / redirect: 서버에서 이동 / usePathname: 언어를 뺀 현재 경로
// useRouter: 코드로 이동 / getPathname: 언어가 붙은 경로 문자열 만들기
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
