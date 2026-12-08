import "server-only";

import Anthropic from "@anthropic-ai/sdk";

import { parsePartialJson } from "../lib/partial-json";
import { requiredExclusions, sanitizeRecommendation } from "../lib/recommend";
import type { RawRecommendation, RecommendRequest, Recommendation } from "../model/types";
import { RECOMMENDATION_SCHEMA, buildUserMessage } from "./prompt";

// .env.example을 복사하면 빈 문자열이 들어오므로 ??가 아니라 ||로 기본값을 씁니다.
const MODEL = process.env.ANTHROPIC_MODEL?.trim() || "claude-opus-5-5";

export function isClaudeEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

type StreamInput = {
  request: RecommendRequest;
  system: string;
  signal: AbortSignal;
  onUpdate: (recommendation: Recommendation) => void;
};

/** 추천을 스트리밍합니다. 끝까지 쓸 수 있는 결과를 얻지 못하면 null을 돌려줍니다. */
export async function streamRecommendation({
  request,
  system,
  signal,
  onUpdate,
}: StreamInput): Promise<Recommendation | null> {
  // 응답이 30초를 넘으면 포기하고(그러면 기본 추천), 실패 시 한 번만 다시 시도합니다.
  const client = new Anthropic({ timeout: 30_000, maxRetries: 1 });
  const exclusions = requiredExclusions(request.chips);
  const stream = client.beta.messages.stream(
    {
      model: MODEL,
      // 응답이 짧은 작업이라 비용 상한을 겸해 낮게 둡니다.
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: "low",
        format: { type: "json_schema", schema: RECOMMENDATION_SCHEMA as never },
      },
      // 길고 변하지 않는 시스템 프롬프트를 캐시해 반복 호출의 비용·시간을 줄입니다.
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: buildUserMessage(request) }],
    },
    { signal },
  );

  let text = "";
  let lastSent = "";
  for await (const event of stream) {
    if (event.type !== "content_block_delta" || event.delta.type !== "text_delta") continue;
    text += event.delta.text;
    // 아직 다 오지 않은 JSON도 읽어 완성된 만큼 화면에 먼저 보냅니다. 단, 보내기 전에 sanitize로 알레르기·없는 상품을 걸러 냅니다.
    const partial = parsePartialJson(text) as RawRecommendation | null;
    const next = sanitizeRecommendation(partial, exclusions);
    const serialized = JSON.stringify(next);
    // 달라진 내용이 있을 때만 화면에 보냅니다.
    if (serialized !== lastSent) {
      lastSent = serialized;
      onUpdate(next);
    }
  }

  const message = await stream.finalMessage();
  console.info("추천 사용량", {
    model: message.model,
    stop: message.stop_reason,
    input: message.usage.input_tokens,
    cacheRead: message.usage.cache_read_input_tokens,
    output: message.usage.output_tokens,
  });
  // 모델이 거절했거나 길이 제한으로 잘렸다면 믿을 수 없으니 기본 추천으로 넘깁니다.
  if (message.stop_reason === "refusal" || message.stop_reason === "max_tokens") return null;
  try {
    return sanitizeRecommendation(JSON.parse(text) as RawRecommendation, exclusions);
  } catch {
    return null;
  }
}
