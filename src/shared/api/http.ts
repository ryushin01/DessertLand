// Wretch: fetch를 짧은 체이닝 문법으로 감싼 작은 HTTP 라이브러리입니다.
import wretch from "wretch";
// 요청을 중간에 취소하거나 시간 제한을 걸 수 있게 해 주는 Wretch 부가 기능입니다.
import AbortAddon from "wretch/addons/abort";

/**
 * 앱 공통 HTTP 클라이언트(Wretch). 요청마다 `.url()`로 주소를 붙여 씁니다.
 * 취소가 필요한 요청은 `.signal(controller)`, 시간 제한은 `.options({ signal: AbortSignal.timeout(ms) })`를 씁니다.
 */
// wretch()로 빈 클라이언트를 만들고, 취소(Abort) 기능을 붙여 앱 전체가 같은 클라이언트를 쓰게 합니다.
export const http = wretch().addon(AbortAddon());

/**
 * Wretch는 2xx가 아닌 응답을 WretchError로 던집니다. 상태 코드를 직접 보고 싶을 때
 * `.res().catch(keepResponse)`로 쓰면 그 응답을 그대로 돌려받습니다. 네트워크 오류·취소는 그대로 던집니다.
 */
// catch로 들어온 error는 무엇이든 될 수 있어서 타입을 unknown으로 받고, 아래에서 직접 확인합니다.
export function keepResponse(error: unknown): Response {
  // 서버가 4xx·5xx로 답한 경우(WretchError)라면, 그 안에 든 응답(Response)을 에러 대신 돌려줍니다.
  if (error instanceof wretch.WretchError) return error.response;
  // 그 밖의 오류(인터넷 끊김, 요청 취소 등)는 숨기지 않고 다시 던져서 호출한 쪽이 처리하게 합니다.
  throw error;
}
