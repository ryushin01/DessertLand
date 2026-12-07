// 브라우저에서만 도는 파일(훅·localStorage 사용)이라는 표시입니다.
"use client";

// jotai: 작은 전역 상태 라이브러리. useAtomValue는 상태 값을 읽기만 하는 훅입니다.
import { useAtomValue } from "jotai";
// atomWithStorage: 값이 바뀔 때 브라우저 저장소에도 자동으로 저장해 주는 상태입니다.
import { atomWithStorage, createJSONStorage } from "jotai/utils";
// useSyncExternalStore: React 밖의 값(브라우저 미디어 쿼리 등)을 안전하게 구독하는 React 훅입니다.
import { useCallback, useSyncExternalStore } from "react";

// 저장소로 localStorage를 쓰고, 값을 JSON(true/false)으로 저장하겠다는 설정입니다.
const storage = createJSONStorage<boolean>(() => localStorage);

/** 여러 화면이 쓰는 미디어 쿼리. 문자열을 한곳에서 관리합니다. */
export const MEDIA = {
  // 사용자가 OS 설정에서 "움직임 줄이기"를 켰는지
  reducedMotion: "(prefers-reduced-motion: reduce)",
  /** 마우스처럼 가리킬 수 있는 정밀한 포인터. 커서·자석 효과는 이때만 켭니다. */
  finePointer: "(hover: hover) and (pointer: fine)",
  // 손가락 터치처럼 거친 포인터
  coarsePointer: "(pointer: coarse)",
} as const;

/** 움직임 멈춤 설정을 저장하는 키. 첫 그림 전에 읽는 곳(인트로 막)도 같은 키를 씁니다. */
export const MOTION_PAUSED_KEY = "dessert-land.motion-paused";

/** KWCAG 6.2.2: 움직임을 사용자가 멈출 수 있게 합니다. */
// 기본값은 false(멈춤 아님)이고, 사용자가 바꾸면 저장소에 남아 새로고침해도 유지됩니다.
export const motionPausedAtom = atomWithStorage(MOTION_PAUSED_KEY, false, storage);

// OS의 "움직임 줄이기" 설정을 읽는 작은 훅입니다.
function usePrefersReducedMotion(): boolean {
  return useMediaQuery(MEDIA.reducedMotion);
}

// 움직임을 켜도 되는지 알려 줍니다. 사용자가 멈추지 않았고 OS도 줄이기를 요청하지 않았을 때만 true입니다.
export function useMotionEnabled(): boolean {
  const paused = useAtomValue(motionPausedAtom);
  const reduced = usePrefersReducedMotion();
  return !paused && !reduced;
}

/** 미디어 쿼리가 맞는지. 서버 렌더링과 하이드레이션 중에는 false라 정적 HTML과 어긋나지 않습니다. */
export function useMediaQuery(query: string): boolean {
  // subscribe: "값이 바뀌면 알려 달라"고 등록하고, 등록 해제 함수를 돌려주는 함수입니다.
  // useCallback으로 감싸 query가 같으면 같은 함수를 유지합니다(구독이 불필요하게 다시 걸리지 않게).
  const subscribe = useCallback(
    (onChange: () => void) => {
      // 브라우저에게 이 미디어 쿼리를 감시하게 합니다.
      const list = window.matchMedia(query);
      // 결과가 바뀔 때마다 React에게 알립니다.
      list.addEventListener("change", onChange);
      // 정리: 화면에서 사라질 때 감시를 해제합니다.
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    // 브라우저에서 지금 값을 읽는 방법
    () => window.matchMedia(query).matches,
    // 서버·하이드레이션 중에는 브라우저가 없으니 false로 가정합니다.
    () => false,
  );
}
