type Area = "local" | "session";

const areaOf = (area: Area): Storage => (area === "local" ? localStorage : sessionStorage);

export function readStorage(key: string, area: Area = "local"): string | null {
  try {
    return areaOf(area).getItem(key);
  } catch {
    return null;
  }
}

export function parseJson(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function readJson(key: string, area: Area = "local"): unknown {
  return parseJson(readStorage(key, area));
}

export function writeStorage(key: string, value: string, area: Area = "local"): boolean {
  try {
    areaOf(area).setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key: string, area: Area = "local"): void {
  try {
    areaOf(area).removeItem(key);
  } catch {
    // 지울 수 없으면 그대로 둡니다.
  }
}
