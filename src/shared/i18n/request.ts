// hasLocale: 어떤 값이 지원하는 언어 목록에 있는지 확인해 주는 함수입니다.
import { hasLocale } from "next-intl";
// getRequestConfig: 요청이 올 때마다 "어떤 언어, 어떤 번역 파일을 쓸지" 정하는 설정을 등록합니다.
import { getRequestConfig } from "next-intl/server";

import { routing } from "./routing";

// 요청마다 한 번씩 실행되어, 이 요청에서 쓸 언어와 번역 문장을 돌려줍니다.
export default getRequestConfig(async ({ requestLocale }) => {
  // 주소에서 읽은 언어 코드입니다(비동기라 await로 기다립니다).
  const requested = await requestLocale;
  // 지원하는 언어면 그대로, 아니면 기본 언어(한국어)로 되돌립니다.
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default,
  };
});
