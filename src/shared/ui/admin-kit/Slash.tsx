import Link from "next/link";
// ElementType: "span"·"h2"처럼 태그 이름이나 컴포넌트를 담을 수 있는 타입입니다.
import type { CSSProperties, ElementType, ReactNode } from "react";

import styles from "./slash.module.css";

/**
 * 레퍼런스(marieweber.fr)의 긴 사선. 원본은 가는 디돈체(Schnyder Wide XL Light)의 "/" 글자라
 * 글꼴 크기의 약 1em 높이·0.49em 폭으로, 오른쪽 위에서 왼쪽 아래로 1px 남짓한 획이 뻗습니다.
 * 무료 대체 글꼴의 "/"는 짧고 굵어서, 같은 비율의 1px 선(SVG)으로 그립니다. 장식이라 화면 읽기에서 뺍니다.
 */
export function SlashMark({ className }: { className?: string }) {
  return (
    // aria-hidden: 꾸미기용이라 화면 읽기 프로그램이 읽지 않게 합니다
    <span className={`${styles.slash} ${className ?? ""}`} aria-hidden="true">
      {/* viewBox는 그림의 내부 좌표 크기, preserveAspectRatio="none"은 칸 크기에 맞춰 비율 상관없이 늘리기, focusable=false는 일부 브라우저에서 SVG에 초점이 가는 것을 막기 */}
      <svg viewBox="0 0 49 107" preserveAspectRatio="none" focusable="false">
        {/* 오른쪽 위에서 왼쪽 아래로 가는 선. non-scaling-stroke는 크기를 늘려도 선 굵기를 1px로 유지합니다 */}
        <line x1="48" y1="2" x2="1" y2="105" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

// 이름 옆 동그란 배지에 들어갈 두 가지 글입니다.
type Badge = {
  /** 원 안의 한 글자(예: 분류 머리글자) */
  short: string;
  /** 가리키면 알약으로 펼쳐질 때의 글(예: 케이크) */
  long: string;
};

type SlashNameProps = {
  /** 화면에 보이고 읽히는 이름 */
  children: string;
  as?: ElementType;
  /** 이름 오른쪽 위의 원형 배지. 장식이므로 같은 정보를 srText로도 줍니다. */
  badge?: Badge;
  /** 배지 정보 등 화면 읽기 프로그램에 함께 읽힐 글 */
  srText?: string;
  /** 처음 나타날 때 글자 나누기 등장(사선이 먼저 들어옴)을 쓸지와 목록 안 순서(지연) */
  order?: number;
  className?: string;
};

/**
 * 원본 첫 화면의 작품 목록 한 줄: 거대한 가는 세리프 이름 + 두 칸 띄운 긴 사선 + 사선 왼쪽 위 원형 배지.
 * 가리키거나 초점이 오면 배지가 검은 알약으로 펼쳐지고, 같은 목록(.slashList)의 다른 이름은 흐려집니다.
 */
export function SlashName({
  children,
  as: Tag = "span",
  badge,
  srText,
  order = 0,
  className,
}: SlashNameProps) {
  // 이름을 글자 단위로 쪼갭니다(글자마다 따로 움직이게 하려는 것).
  const letters = [...children];
  return (
    <Tag
      className={`${styles.name} ${className ?? ""}`}
      // order를 CSS 변수로 넘겨 목록 안 순서대로 시간차를 둡니다
      style={{ "--order": order } as CSSProperties}
    >
      {/* 눈에는 안 보이고 화면 읽기 프로그램만 읽는 글: 이름 전체와 보충 설명 */}
      <span className={styles.srOnly}>
        {children}
        {srText ? ` (${srText})` : ""}
      </span>
      {/* 쪼갠 글자들은 장식이라 읽기에서 뺍니다(위의 숨은 글이 대신 읽힙니다) */}
      <span className={styles.letters} aria-hidden="true">
        {letters.map((letter, index) => (
          <span
            key={index}
            className={styles.letter}
            // 끝에서 몇 번째 글자인지: 뒤쪽부터 차례로 나타나는 시간차 계산에 씁니다
            style={{ "--from-end": letters.length - index } as CSSProperties}
          >
            {letter}
          </span>
        ))}
        {/* 이름과 사선 사이의 두 칸 빈 자리 */}
        <span className={styles.gap}> </span>
        {/* 마지막(0번째) "글자"인 사선. 가장 먼저 들어옵니다 */}
        <span
          className={`${styles.letter} ${styles.slashLetter}`}
          style={{ "--from-end": 0 } as CSSProperties}
        >
          <SlashMark />
          {/* 배지 정보가 있을 때만 사선 위에 동그란 배지를 얹습니다 */}
          {badge ? (
            <span className={styles.badge}>
              <span className={styles.badgeShort}>{badge.short}</span>
              <span className={styles.badgeLong}>{badge.long}</span>
            </span>
          ) : null}
        </span>
      </span>
    </Tag>
  );
}

/** SlashName 목록: 한 줄을 가리키면 나머지가 흐려집니다(원본 1초 색 전환). */
export function SlashList({
  children,
  label,
  className,
}: {
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    // <ul>은 목록 의미를 화면 읽기 프로그램에 전해 줍니다. label은 목록의 이름입니다.
    <ul className={`${styles.list} ${className ?? ""}`} aria-label={label}>
      {children}
    </ul>
  );
}

/**
 * 경로(빵부스러기). 의미는 목록으로 읽히고, 사이의 사선은 CSS 생성 글(대체 텍스트 "")이라 읽히지 않습니다.
 */
export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    // nav + aria-label: "경로"라는 이름의 탐색 영역임을 알립니다
    <nav aria-label="경로" className={styles.crumbs}>
      <ol>
        {items.map((item, index) => (
          // 같은 이름이 두 번 올 수 있어 이름과 순서를 함께 키로 씁니다
          <li key={`${item.label}-${index}`}>
            {/* 주소가 있으면 링크, 없으면(= 지금 화면) 링크 없이 현재 위치라고 표시합니다 */}
            {item.href ? (
              <Link href={item.href}>{item.label}</Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
