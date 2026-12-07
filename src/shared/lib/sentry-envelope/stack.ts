// Sentry가 이해하는 "호출 한 단계" 모양입니다(함수 이름, 파일, 줄·칸 번호, 내 코드인지 여부).
export type StackFrame = {
  function?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  in_app?: boolean;
};

// "    at 함수이름 (파일:줄:칸)" 또는 "    at 파일:줄:칸" 한 줄을 읽는 정규식입니다.
// 괄호 속 그룹이 순서대로 함수 이름, 파일, 줄, 칸입니다.
const LINE = /^\s*at (?:(.+?) \()?(.+?):(\d+):(\d+)\)?$/;

/** V8 형식 스택을 Sentry 프레임으로 바꿉니다. Sentry는 오래된 호출부터 받으므로 순서를 뒤집습니다. */
export function parseStack(stack: string | undefined, limit = 50): StackFrame[] {
  // 스택 문자열이 없으면 빈 목록입니다.
  if (!stack) return [];
  const frames: StackFrame[] = [];
  // 스택은 줄마다 한 단계씩이라 줄 단위로 나눠 하나씩 봅니다.
  for (const line of stack.split("\n")) {
    const match = LINE.exec(line);
    // "at ..." 형식이 아닌 줄(첫 줄의 오류 메시지 등)은 건너뜁니다.
    if (!match) continue;
    // 첫 칸([, ...]의 빈 자리)은 줄 전체라 버리고, 나머지를 이름 붙여 꺼냅니다.
    const [, fn, filename = "", lineno, colno] = match;
    frames.push({
      // 익명 함수라 이름이 없으면 "?"로 표시합니다.
      function: fn || "?",
      filename,
      lineno: Number(lineno),
      colno: Number(colno),
      // 라이브러리(node_modules)나 Node 내부 코드가 아니면 "우리 코드(in_app)"로 표시합니다.
      in_app: !filename.includes("node_modules") && !filename.startsWith("node:"),
    });
    // 너무 길어지지 않게 최대 limit(50)단계까지만 담습니다.
    if (frames.length >= limit) break;
  }
  // 최신 호출이 먼저 나오는 V8 순서를, Sentry가 원하는 오래된 것부터의 순서로 뒤집습니다.
  return frames.reverse();
}
