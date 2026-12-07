type Messages = Record<string, unknown>;

/** 서버 컴포넌트와 메타데이터에서만 쓰는 묶음. 클라이언트로 보내지 않습니다. */
// Set은 "있는지 없는지"를 빠르게 확인하기 좋은 목록입니다. 아래에서 .has()로 확인합니다.
const SERVER_ONLY_NAMESPACES = new Set(["meta", "footer", "notFound"]);

/**
 * 클라이언트 컴포넌트에 넘길 메시지만 고릅니다.
 * 상품 설명(products.<slug>.description)은 상품 상세에서만 쓰므로 서버에서 번역해 속성으로 넘기고,
 * 여기서는 이름만 남깁니다. 모든 화면에 175종의 설명이 실리지 않게 합니다.
 */
export function pickClientMessages(messages: Messages): Messages {
  // 브라우저로 보낼 것만 담을 빈 상자입니다.
  const picked: Messages = {};
  // 번역 묶음을 [이름, 내용] 쌍으로 하나씩 꺼내 돕니다.
  for (const [namespace, value] of Object.entries(messages)) {
    // 서버에서만 쓰는 묶음이면 건너뜁니다(continue = 이번 차례를 끝내고 다음으로).
    if (SERVER_ONLY_NAMESPACES.has(namespace)) continue;
    // 상품 묶음은 설명을 빼고 이름만, 나머지는 그대로 상자에 담습니다.
    picked[namespace] = namespace === "products" ? productNames(value as Messages) : value;
  }
  return picked;
}

// 상품 번역에서 { slug: { name, description } } 중 name만 남깁니다.
function productNames(products: Messages): Messages {
  // 쌍 목록으로 바꿔 → 각 상품을 { name }만 가진 새 객체로 만들고 → 다시 객체로 합칩니다.
  return Object.fromEntries(
    Object.entries(products).map(([slug, value]) => [
      slug,
      { name: (value as { name: string }).name },
    ]),
  );
}
