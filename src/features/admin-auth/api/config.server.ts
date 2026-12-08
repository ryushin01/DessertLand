import "server-only";

import { DEMO_MODE } from "@/shared/config";

import type { AdminAuthConfig } from "../model/session";

/**
 * 어드민 인증 설정. ADMIN_PASSWORD는 사용자가 배포 환경의 비밀값(Cloudflare `wrangler secret`·Vercel 환경 변수)으로 직접 넣는 값입니다(저장소는 만들지 않음).
 * 데모가 꺼진 빌드에서 이 값이 없으면 어드민은 잠긴 채로 둡니다.
 */
export function adminAuthConfig(): AdminAuthConfig {
  const password = process.env.ADMIN_PASSWORD;
  // 너무 짧은 비밀번호는 설정되지 않은 것으로 취급해 약한 비밀번호로 열리는 일을 막습니다.
  return { demo: DEMO_MODE, password: password && password.length >= 12 ? password : undefined };
}
