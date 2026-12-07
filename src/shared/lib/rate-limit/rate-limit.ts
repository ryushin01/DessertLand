// 한 사용자(키)가 지금 구간에 몇 번 썼는지, 그리고 구간이 언제 끝나는지 적어 두는 칸입니다.
type Bucket = { count: number; resetAt: number };

export type RateLimiter = {
  /** 허용되면 true를 돌려주고 사용량을 하나 늘립니다. */
  take: (key: string, now?: number) => boolean;
};

// 메모리가 끝없이 커지지 않게, 동시에 기억하는 사용자 수에 상한을 둡니다.
const MAX_TRACKED_KEYS = 5000;

/**
 * 서버 인스턴스 메모리 기반의 고정 구간 제한입니다.
 * 인스턴스마다 따로 세므로 정확한 상한이 아니라 남용을 줄이는 1차 방어선입니다.
 */
// limit: 구간당 허용 횟수, windowMs: 구간 길이(밀리초)
export function createRateLimiter(limit: number, windowMs: number): RateLimiter {
  // Map: 키(사용자)마다 Bucket 하나를 저장하는 사전입니다. 함수 안에 있으니 이 제한기만의 기억입니다.
  const buckets = new Map<string, Bucket>();
  return {
    // now는 테스트에서 시간을 직접 넣을 수 있게 열어 둔 값입니다. 기본은 현재 시각입니다.
    take(key, now = Date.now()) {
      const bucket = buckets.get(key);
      // 처음 온 사용자이거나 지난 구간이 끝났다면 새 구간을 시작합니다.
      if (!bucket || bucket.resetAt <= now) {
        // 기억 칸이 가득 찼다면 먼저 자리를 만듭니다.
        if (buckets.size >= MAX_TRACKED_KEYS) {
          // 이미 끝난 구간은 더 이상 필요 없으니 지웁니다.
          for (const [storedKey, stored] of buckets) {
            if (stored.resetAt <= now) buckets.delete(storedKey);
          }
          // 만료된 항목이 없으면 가장 오래된 항목부터 지워 메모리를 제한합니다.
          if (buckets.size >= MAX_TRACKED_KEYS) {
            // Map은 넣은 순서를 기억하므로 첫 번째 키가 가장 오래된 것입니다.
            const oldest = buckets.keys().next().value;
            if (oldest !== undefined) buckets.delete(oldest);
          }
        }
        // 이번이 구간의 첫 요청이니 사용 횟수 1로 시작하고, 끝나는 시각을 적어 둡니다.
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }
      // 이번 구간의 허용 횟수를 다 썼다면 거절합니다.
      if (bucket.count >= limit) return false;
      // 아직 여유가 있으면 횟수를 하나 늘리고 허용합니다.
      bucket.count += 1;
      return true;
    },
  };
}

/** Cloudflare가 덮어쓰는 `cf-connecting-ip`를 우선하고, Vercel 등은 `x-real-ip`를 씁니다. 알 수 없으면 한 묶음으로 셉니다. */
export function clientKey(headers: Headers): string {
  return (
    // 믿을 수 있는 순서대로 요청자의 IP를 찾습니다(앞의 것이 없으면 ?? 다음 것으로).
    headers.get("cf-connecting-ip") ??
    headers.get("x-real-ip") ??
    // x-forwarded-for는 "처음 IP, 중간 IP, ..." 목록이라 쉼표로 쪼개 첫 번째(실제 사용자)만 씁니다.
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    // 아무 단서도 없으면 모두 "unknown" 한 묶음으로 셉니다.
    "unknown"
  );
}
