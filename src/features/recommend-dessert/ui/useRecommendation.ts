"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { appendRecommendationRecord } from "@/entities/recommendation-log";
import { loadHttp } from "@/shared/api";
import { DEMO_MODE } from "@/shared/config";

import { parseRecommendEvent } from "../model/parse-event";
import type { Pick, RecommendRequest } from "../model/types";

export type RecommendStatus = "idle" | "loading" | "done" | "error" | "limited";

type State = {
  status: RecommendStatus;
  intro: string;
  picks: Pick[];
  source: "ai" | "basic" | null;
};

const INITIAL: State = { status: "idle", intro: "", picks: [], source: null };

export function useRecommendation() {
  const [state, setState] = useState<State>(INITIAL);
  const controllerRef = useRef<AbortController | null>(null);

  // 화면에서 사라질 때 진행 중인 요청을 취소합니다.
  useEffect(() => () => controllerRef.current?.abort(), []);

  const recommend = useCallback(async (data: RecommendRequest) => {
    // 새로 요청하면 이전 응답은 버립니다.
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setState({ ...INITIAL, status: "loading" });
    try {
      const { http, keepResponse } = await loadHttp();
      // 429(요청 한도)를 따로 알리려고 상태 코드와 관계없이 응답을 받고, 본문 스트림은 직접 읽습니다.
      const response = await http
        .url("/api/recommend")
        .signal(controller)
        .json(data)
        .post()
        .res()
        .catch(keepResponse);
      if (response.status === 429) {
        setState({ ...INITIAL, status: "limited" });
        return;
      }
      if (!response.ok || !response.body) throw new Error(`응답 ${response.status}`);

      // 응답 본문을 글자로 바꿔 한 덩어리씩 읽습니다(서버가 줄 단위 JSON을 흘려 보내는 NDJSON 방식).
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let finished = false;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          // 덩어리가 줄 중간에서 끊길 수 있어, 완성된 줄만 처리하고 마지막 미완성 줄은 다음 덩어리와 이어 붙이려고 buffer에 남깁니다.
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            if (!line) continue;
            const event = parseRecommendEvent(line);
            // 모양이 틀린 줄이나 서버의 오류 이벤트는 실패로 처리합니다.
            if (!event || event.type === "error") throw new Error("추천 실패");
            if (event.type === "update") {
              setState({ status: "loading", intro: event.intro, picks: event.picks, source: null });
            } else {
              finished = true;
              // 공개 데모: 어드민 "AI 추천 기록"에 보이도록 조건·결과만 이 브라우저에 남깁니다(문장은 남기지 않음).
              if (DEMO_MODE)
                appendRecommendationRecord({
                  at: Date.now(),
                  locale: data.locale,
                  chips: data.chips,
                  withQuery: data.query.trim().length > 0,
                  source: event.source,
                  picks: event.picks.map((pick) => pick.slug),
                });
              setState({
                status: "done",
                intro: event.intro,
                picks: event.picks,
                source: event.source,
              });
            }
          }
        }
      } finally {
        // 중간에 빠져나와도(오류 이벤트, 형식 오류) 스트림을 닫아 연결과 버퍼를 놓아 줍니다.
        void reader.cancel().catch(() => undefined);
      }
      // "done" 이벤트 없이 스트림이 끝나면 중간에 끊긴 것이므로 실패로 봅니다.
      if (!finished) throw new Error("응답이 끊겼습니다");
    } catch {
      // 직접 취소한 경우(새 요청·화면 이탈)는 오류 화면을 보여 주지 않습니다.
      if (controller.signal.aborted) return;
      setState({ ...INITIAL, status: "error" });
    }
  }, []);

  return { ...state, recommend };
}
