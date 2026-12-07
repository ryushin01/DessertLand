// 브라우저에서만 도는 컴포넌트(훅·애니메이션 사용)라는 표시입니다.
"use client";

import { useRef, type ElementType } from "react";
import { css } from "styled-system/css";

import { gsap, useGsap } from "@/shared/lib/gsap";
import { useMotionEnabled } from "@/shared/lib/motion";

// 단어 한 칸의 "가면": 글자가 아래에서 올라올 때 칸 밖은 잘려 보이지 않게 합니다.
const clip = css({ display: "inline-block", overflow: "clip", verticalAlign: "bottom" });
// 글자 한 개. 움직일 것이라고 브라우저에 미리 알려(willChange) 부드럽게 그리게 합니다.
const char = css({ display: "inline-block", willChange: "transform" });
// 눈에는 안 보이지만 화면 읽기 프로그램은 읽는 숨김 스타일
const hidden = css({ srOnly: true });

type RevealTextProps = {
  text: string;
  as?: ElementType;
  className?: string;
  /** 스크롤 없이 바로 재생합니다. */
  immediate?: boolean;
  id?: string;
};

/** 글자를 가면 아래에서 올리는 제목입니다. 스크린 리더는 원문만 읽습니다. */
export function RevealText({ text, as: Tag = "span", className, immediate, id }: RevealTextProps) {
  // 애니메이션의 범위가 되는 바깥 요소를 가리키는 ref
  const ref = useRef<HTMLElement>(null);
  // 움직임을 켜도 되는지(사용자 설정·OS 설정 반영)
  const enabled = useMotionEnabled();

  useGsap(
    ref,
    // root: 바깥 요소, select: root 안에서 요소를 찾는 도구
    ({ root, select }) => {
      // gsap.from: "이 상태에서 시작해 지금 모습으로" 움직입니다
      gsap.from(select("[data-char]"), {
        // 자기 높이의 115%만큼 아래(가면 밖)에서 시작
        yPercent: 115,
        // 살짝 기울어진 채로 올라옵니다
        rotate: 6,
        duration: 1.1,
        // 빠르게 시작해 천천히 멈추는 곡선
        ease: "expo.out",
        // 글자마다 0.025초씩 늦게 시작해 물결처럼 이어집니다
        stagger: { each: 0.025, from: "start" },
        // immediate면 바로 재생, 아니면 스크롤로 화면 아래 12%(top 88%) 지점에 들어올 때 한 번만 재생합니다
        ...(immediate ? {} : { scrollTrigger: { trigger: root, start: "top 88%", once: true } }),
      });
    },
    enabled,
    // 글이나 재생 방식이 바뀌면 애니메이션을 처음부터 다시 만듭니다
    `${immediate}|${text}`,
  );

  // 공백 기준으로 단어를 나눕니다(단어 중간에서 줄이 바뀌지 않게 단어 단위로 묶기 위함)
  const words = text.split(" ");
  return (
    <Tag ref={ref} className={className} id={id}>
      {/* 읽기용 원문(보이지 않음) */}
      <span className={hidden}>{text}</span>
      {/* 아래는 눈으로 보는 용도의 쪼갠 글자들이라 읽기에서 뺍니다 */}
      <span aria-hidden="true">
        {words.map((word, wordIndex) => (
          <span key={`${word}-${wordIndex}`}>
            <span className={clip}>
              {/* Array.from: 한글·이모지도 깨지지 않게 글자 단위로 나눕니다 */}
              {Array.from(word).map((letter, letterIndex) => (
                // data-char: 위 애니메이션이 움직일 글자를 찾는 표시
                <span key={letterIndex} data-char className={char}>
                  {letter}
                </span>
              ))}
            </span>
            {/* 마지막 단어가 아니면 뒤에 공백을 하나 둡니다 */}
            {wordIndex < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </Tag>
  );
}
