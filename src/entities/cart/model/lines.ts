export type CartLine = { slug: string; quantity: number };

export const MAX_QUANTITY = 20;

// 수량을 0~최대(20) 사이 정수로 맞춥니다. 소수는 버리고(trunc), 범위를 벗어나면 끝값으로 붙입니다.
const clamp = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(0, Math.trunc(quantity)));

export function addLine(lines: CartLine[], slug: string, quantity = 1): CartLine[] {
  const existing = lines.find((line) => line.slug === slug);
  // 처음 담는 상품은 새 줄로 추가합니다. 0 이하로 들어와도 최소 1개로 담습니다.
  if (!existing) return [...lines, { slug, quantity: Math.max(1, clamp(quantity)) }];
  return lines.map((line) =>
    line.slug === slug ? { ...line, quantity: clamp(line.quantity + quantity) } : line,
  );
}

export function setLineQuantity(lines: CartLine[], slug: string, quantity: number): CartLine[] {
  const next = clamp(quantity);
  // 수량을 0으로 만들면 줄 자체를 지웁니다.
  if (next === 0) return removeLine(lines, slug);
  return lines.map((line) => (line.slug === slug ? { ...line, quantity: next } : line));
}

export function removeLine(lines: CartLine[], slug: string): CartLine[] {
  return lines.filter((line) => line.slug !== slug);
}

export function countItems(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

/** 주문에서 뺀 상품(excluded)을 제외한, 주문할 줄만 돌려줍니다. 새로 담은 상품은 처음부터 주문에 들어갑니다. */
export function selectLines(lines: CartLine[], excluded: readonly string[]): CartLine[] {
  return lines.filter((line) => !excluded.includes(line.slug));
}

/** 결제한 상품만 장바구니에서 뺍니다. 고르지 않은 상품은 그대로 남깁니다. */
export function removePurchased(lines: CartLine[], purchased: readonly string[]): CartLine[] {
  return lines.filter((line) => !purchased.includes(line.slug));
}

/**
 * 결제한 수량만큼 장바구니에서 뺍니다. 결제 뒤 같은 상품을 더 담았으면 그만큼은 남고, 다 빠진 줄은 지웁니다.
 * 여러 주문에서 같은 상품을 샀으면 산 수량을 모두 더해 뺍니다.
 */
export function deductPurchased(lines: CartLine[], purchased: readonly CartLine[]): CartLine[] {
  // 산 상품별 수량을 모읍니다(같은 상품이 여러 주문에 있어도 합산).
  const bought = new Map<string, number>();
  for (const { slug, quantity } of purchased) bought.set(slug, (bought.get(slug) ?? 0) + quantity);
  return lines.flatMap((line) => {
    const quantity = bought.get(line.slug);
    if (quantity === undefined) return [line];
    // 결제 뒤 더 담은 수량이 있으면 그만큼은 남기고, 0 이하면 줄을 지웁니다(빈 배열 = 줄 삭제).
    const left = line.quantity - quantity;
    return left > 0 ? [{ ...line, quantity: left }] : [];
  });
}
