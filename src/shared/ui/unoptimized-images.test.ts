import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

function collect(dir: string, found: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) collect(path, found);
    else if (/\.tsx$/.test(name) && !/\.(test|stories)\.tsx$/.test(name)) found.push(path);
  }
  return found;
}

describe("운영 이미지", () => {
  // 이미지 변환(/_next/image)은 호스팅 무료 한도를 넘으면 그림이 깨지고 Workers에는 변환 서비스도 없습니다.
  // 사진은 미리 줄인 파일이라 원본을 그대로 보냅니다(`unoptimized`).
  it("모든 next/image 그림은 변환 없이 원본 파일을 그대로 씁니다", () => {
    const missing: string[] = [];
    for (const file of collect(join(process.cwd(), "src"))) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(/<Image\b[\s\S]*?\/>/g)) {
        if (!/\bunoptimized\b/.test(match[0])) {
          const line = source.slice(0, match.index).split("\n").length;
          missing.push(`${file.replace(process.cwd() + "/", "")}:${line}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });
});
