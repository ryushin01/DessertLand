/**
 * 어드민 세션 쿠키. 서버(API 라우트)와 proxy(Edge 런타임)가 함께 쓰므로 Web Crypto만 씁니다.
 * - 공개 데모: "관리자로 둘러보기"를 누르면 값 "demo"를 넣습니다(비밀값 없음, 데모 빌드에서만 인정).
 * - 실제 인증: ADMIN_PASSWORD로 서명한 만료 시각(v1.<만료>.<서명>). 비밀번호를 바꾸면 모든 세션이 끝납니다.
 */
export const ADMIN_COOKIE = "dl_admin";
export const DEMO_SESSION = "demo";
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export type AdminAuthConfig = { demo: boolean; password: string | undefined };

// Edge 런타임(proxy)에서도 돌도록 Node 전용 crypto 대신 브라우저 표준인 Web Crypto API만 씁니다.
const encoder = new TextEncoder();

function toBase64Url(bytes: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  // URL·쿠키에 안전한 Base64URL로 바꿉니다(+ → -, / → _, 끝의 = 제거).
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    // HMAC-SHA256 서명 키. 앞에 고정 문구를 붙여 같은 비밀번호를 다른 용도에 써도 서명이 겹치지 않게 합니다.
    encoder.encode(`dessert-land-admin:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

/** 길이가 같아도 앞에서 다른 글자를 만나면 바로 끝나지 않게 끝까지 비교합니다. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1)
    // 하나라도 다른 글자가 있으면 diff가 0이 아니게 되며, 중간에 멈추지 않고 끝까지 비교해 응답 시간으로 비밀번호를 추측하기 어렵게 합니다.
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
}

export async function createSessionToken(secret: string, now: number): Promise<string> {
  const expires = String(now + SESSION_TTL_MS);
  return `v1.${expires}.${await sign(secret, expires)}`;
}

/** 쿠키 값이 지금 유효한 어드민 세션인지 봅니다. */
export async function isValidSession(
  token: string | undefined,
  config: AdminAuthConfig,
  now: number,
): Promise<boolean> {
  if (!token) return false;
  if (token === DEMO_SESSION) return config.demo;
  if (!config.password) return false;
  // 토큰 형식은 v1.<만료 시각>.<서명>입니다. 모양이 틀리거나 만료됐으면 서명을 계산하기 전에 거절합니다.
  const [version, expires, signature] = token.split(".");
  if (version !== "v1" || !expires || !signature || !/^\d{1,15}$/.test(expires)) return false;
  if (Number(expires) <= now) return false;
  return sameText(signature, await sign(config.password, expires));
}

/** 비밀번호 비교. 두 값을 같은 길이의 서명으로 바꿔 끝까지 비교합니다. */
export async function isPasswordCorrect(input: string, password: string): Promise<boolean> {
  // 입력값과 정답을 각각 같은 길이의 서명으로 바꿔 비교합니다(길이 차이로 정보가 새지 않게).
  const [a, b] = await Promise.all([sign(password, input), sign(password, password)]);
  return sameText(a, b);
}
