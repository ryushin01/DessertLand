import { z } from "zod";

import { http } from "@/shared/api/index.server";

import { createRateLimiter } from "./rate-limit";

export type SharedRateLimiter = {
  /** 허용되면 true를 돌려주고 사용량을 하나 늘립니다. */
  take: (key: string, now?: number) => Promise<boolean>;
};

// Redis가 느릴 때 로그인·결제가 오래 멈추지 않게, 이만큼만 기다리고 메모리 결과를 씁니다.
const TIMEOUT_MS = 1000;

// 파이프라인 응답은 명령마다 { result } 하나입니다. 첫 명령(INCR)의 값만 씁니다.
const pipelineSchema = z.tuple([z.object({ result: z.number() })]).rest(z.unknown());

// 운영에서 Redis로 세고 있는지 로그로 확인할 수 있게, 인스턴스마다 처음 한 번만 남깁니다.
let reported = false;
function reportOnce(message: string) {
  if (reported) return;
  reported = true;
  console.info(message);
}

const SECRET_NAMES = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"] as const;

/** 비밀값이 둘 다 있을 때만 접속 정보를 돌려줍니다. 요청마다 읽어 비밀값을 넣고 빼면 바로 따릅니다. */
function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

/** 사용자 주소(IP)를 바깥 서비스에 그대로 남기지 않도록, 토큰을 열쇠로 한 해시로 바꿉니다. */
async function hashKey(secret: string, key: string): Promise<string> {
  const encoder = new TextEncoder();
  const algorithm = { name: "HMAC", hash: "SHA-256" };
  const hmac = await crypto.subtle.importKey("raw", encoder.encode(secret), algorithm, false, [
    "sign",
  ]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", hmac, encoder.encode(key)));
  return Array.from(bytes.subarray(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/**
 * 모든 서버 인스턴스가 함께 세는 고정 구간 제한입니다(Upstash Redis, HTTP).
 * 메모리로 먼저 세고, 통과한 요청만 Redis에서 한 번 더 셉니다. 그래서 비밀값이 없거나 Redis가 답하지 않아도
 * 인스턴스마다의 상한은 늘 남고(AI 비용 상한이 풀리지 않음), 이미 막힌 요청은 Redis 명령을 쓰지 않습니다.
 * name은 제한기마다 달라야 합니다(같은 이름은 같은 수를 셈).
 */
export function createSharedRateLimiter(
  name: string,
  limit: number,
  windowMs: number,
): SharedRateLimiter {
  const memory = createRateLimiter(limit, windowMs);
  return {
    async take(key, now = Date.now()) {
      if (!memory.take(key, now)) return false;
      const redis = redisConfig();
      if (!redis) {
        // 비밀값을 만들었는데 내용이 비어 있으면 조용히 메모리로 돌아가므로, 이름만 알립니다(값은 남기지 않음).
        const empty = SECRET_NAMES.filter((secret) => process.env[secret]?.trim() === "");
        if (empty.length > 0)
          reportOnce(`공유 요청 제한 사용 안 함: 내용이 빈 비밀 이름 ${empty.join(", ")}`);
        return true;
      }
      try {
        // 키에 구간 번호를 넣어, 구간이 바뀌면 새로 셉니다. 만료는 지난 키를 치우는 일만 합니다.
        const id = `dessert-land:limit:${name}:${Math.floor(now / windowMs)}:${await hashKey(redis.token, key)}`;
        const body: unknown = await http
          .url(`${redis.url}/pipeline`)
          .auth(`Bearer ${redis.token}`)
          .options({ signal: AbortSignal.timeout(TIMEOUT_MS) })
          .json([
            ["INCR", id],
            ["PEXPIRE", id, String(windowMs)],
          ])
          .post()
          .json();
        const { result } = pipelineSchema.parse(body)[0];
        reportOnce("공유 요청 제한 사용 중");
        return result <= limit;
      } catch (error) {
        // 주소·토큰이 섞이지 않게 오류 이름만 남깁니다.
        console.error("공유 요청 제한 실패", error instanceof Error ? error.name : "unknown");
        return true;
      }
    },
  };
}
