// Next.js의 Image: 이미지를 알맞은 크기로 불러오는 컴포넌트입니다.
import Image from "next/image";

// size: 가로·세로 픽셀 크기(정사각형)
type LogoProps = { className?: string; size?: number };

/** 디저트 랜드 로고(소프트아이스크림 아이콘, Noto Emoji). 이름은 부모 요소(링크의 aria-label 등)에서 제공합니다. */
export function Logo({ className, size = 36 }: LogoProps) {
  return (
    <Image
      // 이미 작은 PNG라 Next.js의 이미지 변환(최적화)을 거치지 않고 그대로 씁니다.
      unoptimized
      src="/brand/logo.png"
      // 장식 이미지는 alt를 빈 문자열로 두고 aria-hidden으로 읽기에서 뺍니다.
      alt=""
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
    />
  );
}
