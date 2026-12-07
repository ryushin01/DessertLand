"use client";

import { useSyncExternalStore } from "react";

import { RECOMMENDATION_LOG_KEY, type RecommendationRecord } from "./log";
import { readRecommendationLog } from "./read";
import { createSeedRecommendations } from "./seed";
import { readStorage } from "@/shared/lib/storage";

type Snapshot = { records: RecommendationRecord[]; local: number } | null;

let cache: { raw: string | null; withSeed: boolean; value: Snapshot } | null = null;

const subscribe = (callback: () => void) => {
  const onStorage = (event: StorageEvent) => {
    // key가 null이면 저장소 전체를 비운 경우이므로 이때도 다시 읽습니다.
    if (event.key === null || event.key === RECOMMENDATION_LOG_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
};

function read(withSeed: boolean): Snapshot {
  const raw = readStorage(RECOMMENDATION_LOG_KEY);
  if (cache && cache.raw === raw && cache.withSeed === withSeed) return cache.value;
  const local = readRecommendationLog();
  // 이 브라우저의 기록에 (데모일 때) 시드 기록을 더해 최신순으로 정렬합니다.
  const records = [...local, ...(withSeed ? createSeedRecommendations(Date.now()) : [])].sort(
    (a, b) => b.at - a.at,
  );
  cache = { raw, withSeed, value: { records, local: local.length } };
  return cache.value;
}

/** 추천 기록(최신이 앞). withSeed면 공개 데모 시드 기록을 더합니다. 서버 렌더링 중에는 null입니다. */
export function useRecommendationRecords(withSeed: boolean): Snapshot {
  return useSyncExternalStore(
    subscribe,
    () => read(withSeed),
    () => null,
  );
}
