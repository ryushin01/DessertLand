// @vitest-environment node
import { HttpResponse, http } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/_app/mocks/node";

import { createSharedRateLimiter } from "./shared-rate-limit.server";

const URL = "https://fake-redis.test";
const WINDOW = 60_000;

/** 여러 서버 인스턴스가 함께 쓰는 Redis 흉내. 받은 명령과 센 값을 남깁니다. */
function fakeRedis() {
  const counts = new Map<string, number>();
  const calls: { auth: string | null; commands: string[][] }[] = [];
  server.use(
    http.post(`${URL}/pipeline`, async ({ request }) => {
      const commands = (await request.json()) as string[][];
      calls.push({ auth: request.headers.get("authorization"), commands });
      const key = commands[0]?.[1] ?? "";
      counts.set(key, (counts.get(key) ?? 0) + 1);
      return HttpResponse.json([{ result: counts.get(key) }, { result: 1 }]);
    }),
  );
  return { counts, calls };
}

describe("createSharedRateLimiter", () => {
  beforeEach(() => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", URL);
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "fake-token");
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("인스턴스가 달라도 같은 수를 세어 상한을 지킵니다", async () => {
    fakeRedis();
    const one = createSharedRateLimiter("t1", 2, WINDOW);
    const two = createSharedRateLimiter("t1", 2, WINDOW);
    expect(await one.take("a", 0)).toBe(true);
    expect(await two.take("a", 10)).toBe(true);
    expect(await two.take("a", 20)).toBe(false);
    expect(await two.take("b", 20)).toBe(true);
    // 메모리 구간은 첫 요청(10)부터, Redis 구간은 시계 기준이라 둘 다 지난 뒤에 풀립니다.
    expect(await two.take("a", WINDOW + 10)).toBe(true);
  });

  it("한 번에 명령 두 개(세기·만료)만 보내고, 키에 주소를 그대로 넣지 않습니다", async () => {
    const { calls } = fakeRedis();
    await createSharedRateLimiter("login", 5, WINDOW).take("203.0.113.7", 0);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.auth).toBe("Bearer fake-token");
    const [count, expire] = calls[0]?.commands ?? [];
    expect(count?.[0]).toBe("INCR");
    expect(expire).toEqual(["PEXPIRE", count?.[1], String(WINDOW)]);
    expect(JSON.stringify(calls)).not.toContain("203.0.113.7");
  });

  it("Redis로 센 것을 인스턴스마다 한 번만 로그로 알립니다", async () => {
    vi.resetModules();
    const fresh = await import("./shared-rate-limit.server");
    fakeRedis();
    const limiter = fresh.createSharedRateLimiter("t5", 5, WINDOW);
    await limiter.take("a", 0);
    await limiter.take("a", 1);
    expect(console.info).toHaveBeenCalledTimes(1);
  });

  it("비밀값이 비어 있으면 값이 아니라 이름만 로그로 알립니다", async () => {
    vi.resetModules();
    vi.stubEnv("UPSTASH_REDIS_REST_URL", " ");
    const fresh = await import("./shared-rate-limit.server");
    await fresh.createSharedRateLimiter("t6", 5, WINDOW).take("a", 0);
    expect(console.info).toHaveBeenCalledWith(
      "공유 요청 제한 사용 안 함: 내용이 빈 비밀 이름 UPSTASH_REDIS_REST_URL",
    );
  });

  it("메모리에서 이미 막힌 요청은 Redis를 부르지 않습니다", async () => {
    const { calls } = fakeRedis();
    const limiter = createSharedRateLimiter("t2", 1, WINDOW);
    await limiter.take("a", 0);
    expect(await limiter.take("a", 1)).toBe(false);
    expect(calls).toHaveLength(1);
  });

  it.each([
    ["주소", "UPSTASH_REDIS_REST_URL"],
    ["토큰", "UPSTASH_REDIS_REST_TOKEN"],
  ])("%s가 없으면 Redis를 부르지 않고 메모리로 셉니다", async (_, name) => {
    vi.stubEnv(name, "");
    const { calls } = fakeRedis();
    const limiter = createSharedRateLimiter("t3", 1, WINDOW);
    expect(await limiter.take("a", 0)).toBe(true);
    expect(await limiter.take("a", 1)).toBe(false);
    expect(calls).toHaveLength(0);
  });

  it.each([
    ["연결 실패", () => HttpResponse.error()],
    ["한도 초과 등 오류 상태", () => HttpResponse.json({ error: "ERR" }, { status: 429 })],
    ["모르는 모양", () => HttpResponse.json([{ error: "ERR" }, { result: 0 }])],
  ])("Redis가 %s여도 상한은 메모리로 지킵니다", async (_, respond) => {
    server.use(http.post(`${URL}/pipeline`, respond));
    const limiter = createSharedRateLimiter("t4", 2, WINDOW);
    expect(await limiter.take("a", 0)).toBe(true);
    expect(await limiter.take("a", 1)).toBe(true);
    expect(await limiter.take("a", 2)).toBe(false);
  });
});
