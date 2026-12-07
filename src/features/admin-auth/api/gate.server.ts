import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_COOKIE, isValidSession } from "../model/session";
import { adminAuthConfig } from "./config.server";

export const isAdminPath = (pathname: string) =>
  pathname === "/admin" || pathname.startsWith("/admin/");

/**
 * proxy가 어드민 화면 요청마다 부릅니다. 세션이 없으면 들어가기 화면(/admin/login)으로 보내고,
 * 들어온 뒤에 들어가기 화면을 열면 대시보드로 보냅니다. 화면은 언어 주소(/ko 등)로 보내지 않습니다.
 */
export async function adminGate(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;
  const signedIn = await isValidSession(
    request.cookies.get(ADMIN_COOKIE)?.value,
    adminAuthConfig(),
    Date.now(),
  );
  // 로그인 화면이면서 이미 로그인했으면 대시보드로, 로그인 화면이 아닌데 로그인하지 않았으면 로그인 화면으로 보냅니다.
  const isLogin = pathname === "/admin/login";
  if (isLogin && signedIn) return NextResponse.redirect(new URL("/admin", request.url));
  if (!isLogin && !signedIn) {
    const url = new URL("/admin/login", request.url);
    // 로그인 뒤 원래 보려던 화면으로 돌아오도록 현재 주소를 next에 담습니다.
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
