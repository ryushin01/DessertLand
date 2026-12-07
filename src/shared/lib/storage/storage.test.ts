import { afterEach, describe, expect, it, vi } from "vitest";

import { readJson, readStorage, removeStorage, writeStorage } from "./storage";

describe("브라우저 저장소 도우미", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("쓴 값을 읽고, 지우면 null을 돌려줍니다", () => {
    expect(writeStorage("key", "value")).toBe(true);
    expect(readStorage("key")).toBe("value");
    removeStorage("key");
    expect(readStorage("key")).toBeNull();
  });

  it("세션 저장소를 따로 다룹니다", () => {
    writeStorage("key", "session", "session");
    expect(readStorage("key", "session")).toBe("session");
    expect(readStorage("key")).toBeNull();
  });

  it("JSON은 풀어서, 없거나 깨졌으면 null로 돌려줍니다", () => {
    expect(readJson("missing")).toBeNull();
    localStorage.setItem("broken", "{");
    expect(readJson("broken")).toBeNull();
    localStorage.setItem("list", "[1,2]");
    expect(readJson("list")).toEqual([1, 2]);
  });

  it("저장소가 막혀 있어도 오류를 던지지 않습니다", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readStorage("key")).toBeNull();
    expect(readJson("key")).toBeNull();
    expect(writeStorage("key", "value")).toBe(false);
    expect(() => removeStorage("key")).not.toThrow();
  });
});
