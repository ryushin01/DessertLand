"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffectEvent, useLayoutEffect, type RefObject } from "react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger };

export type GsapScope<T extends HTMLElement> = {
  root: T;
  select: (query: string) => HTMLElement[];
};

export function useGsap<T extends HTMLElement>(
  scope: RefObject<T | null>,
  setup: (scope: GsapScope<T>) => void | (() => void),
  enabled: boolean,
  resetOn: string | number | boolean = "",
): void {
  const run = useEffectEvent((root: T) =>
    setup({ root, select: (query) => Array.from(root.querySelectorAll<HTMLElement>(query)) }),
  );

  useLayoutEffect(() => {
    const root = scope.current;
    if (!enabled || !root) return;
    const context = gsap.context(() => run(root), root);
    return () => context.revert();
  }, [enabled, scope, resetOn]);
}
