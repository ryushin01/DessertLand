import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ pathname: "/" }));
const lenis = vi.hoisted(() => ({
  on: vi.fn(),
  raf: vi.fn(),
  destroy: vi.fn(),
  scrollTo: vi.fn(),
}));

vi.mock("lenis", () => ({
  default: function Lenis() {
    return lenis;
  },
}));
vi.mock("@/shared/i18n", () => ({ usePathname: () => state.pathname }));
vi.mock("@/shared/lib/motion", async () => {
  const { setLenis, getLenis } = await import("@/shared/lib/motion/lenis");
  return { setLenis, getLenis, useMotionEnabled: () => true };
});
vi.mock("@/shared/lib/gsap", () => ({
  ScrollTrigger: { update: vi.fn() },
  gsap: { ticker: { add: vi.fn(), remove: vi.fn(), lagSmoothing: vi.fn() } },
}));

const { SmoothScroll } = await import("./SmoothScroll");

describe("SmoothScroll", () => {
  beforeEach(() => {
    lenis.scrollTo.mockClear();
    state.pathname = "/";
  });

  it("처음 열 때는 위치를 옮기지 않고, 경로가 바뀌면 맨 위로 바로 이동한다", () => {
    const { rerender } = render(<SmoothScroll />);
    expect(lenis.scrollTo).not.toHaveBeenCalled();
    state.pathname = "/products";
    rerender(<SmoothScroll />);
    expect(lenis.scrollTo).toHaveBeenCalledWith(0, { immediate: true, force: true });
  });

  it("경로가 그대로면(언어만 바꾸거나 다시 그릴 때) 옮기지 않는다", () => {
    const { rerender } = render(<SmoothScroll />);
    rerender(<SmoothScroll />);
    expect(lenis.scrollTo).not.toHaveBeenCalled();
  });
});
