"use client";

import { useSetAtom } from "jotai";
import { useTranslations } from "next-intl";

import {
  addLine,
  cartAnnouncementAtom,
  cartExcludedAtom,
  cartLinesAtom,
  cartOpenAtom,
} from "@/entities/cart";
import { useProductName } from "@/entities/product";
import { Button, Icon } from "@/shared/ui";

type AddToCartButtonProps = {
  slug: string;
  quantity?: number;
  /** 화면에 보이는 문구. */
  children: React.ReactNode;
  /** 문맥이 부족한 짧은 문구일 때의 접근 가능한 이름. 화면 문구를 포함해야 합니다. */
  accessibleName?: string;
  size?: "md" | "sm";
  tone?: "solid" | "outline";
};

export function AddToCartButton({
  slug,
  quantity = 1,
  children,
  accessibleName,
  size,
  tone,
}: AddToCartButtonProps) {
  const tCart = useTranslations("cart");
  const productName = useProductName();
  const setLines = useSetAtom(cartLinesAtom);
  const setOpen = useSetAtom(cartOpenAtom);
  const setExcluded = useSetAtom(cartExcludedAtom);
  const announce = useSetAtom(cartAnnouncementAtom);

  return (
    <Button
      size={size}
      tone={tone}
      aria-label={accessibleName}
      data-magnetic
      onClick={() => {
        setLines((lines) => addLine(lines, slug, quantity));
        // 다시 담은 상품은 주문에 넣습니다.
        setExcluded((excluded) => excluded.filter((item) => item !== slug));
        // 장바구니 서랍이 열릴 때 화면 읽기 프로그램이 "○○을 담았습니다"를 함께 읽도록 안내 문구를 저장합니다.
        announce(tCart("added", { name: productName(slug) }));
        setOpen(true);
      }}
    >
      <Icon name="shopping-bag" />
      {children}
    </Button>
  );
}
