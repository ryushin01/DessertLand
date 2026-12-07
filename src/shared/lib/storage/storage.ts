// "local"은 브라우저를 닫아도 남는 저장소, "session"은 탭을 닫으면 사라지는 저장소입니다.
type Area = "local" | "session";

const areaOf = (area: Area): Storage => (area === "local" ? localStorage : sessionStorage);

// 문자열을 읽습니다. 저장소가 막혀 있거나(사생활 보호 모드 등) 접근에 실패해도 앱이 멈추지 않고 null을 돌려줍니다.
export function readStorage(key: string, area: Area = "local"): string | null {
  try {
    return areaOf(area).getItem(key);
  } catch {
    return null;
  }
}

// JSON 문자열을 값으로 바꿉니다. 비었거나 깨진 JSON이면 예외 대신 null입니다. 결과는 믿을 수 없으니 unknown으로 두고, 쓰는 쪽에서 검사합니다.
export function parseJson(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// "읽기 + JSON 풀기"를 한 번에 합니다.
export function readJson(key: string, area: Area = "local"): unknown {
  return parseJson(readStorage(key, area));
}

// 저장합니다. 용량이 가득 차거나 막힌 경우를 대비해, 성공하면 true·실패하면 false로 알려 줍니다.
export function writeStorage(key: string, value: string, area: Area = "local"): boolean {
  try {
    areaOf(area).setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

// 지웁니다. 실패해도 큰 문제가 아니므로 조용히 넘어갑니다.
export function removeStorage(key: string, area: Area = "local"): void {
  try {
    areaOf(area).removeItem(key);
  } catch {
    // 지울 수 없으면 그대로 둡니다.
  }
}
