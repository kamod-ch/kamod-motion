/**
 * @vitest-environment node
 */
import { h } from "preact";
import { describe, expect, it, vi } from "vitest";

const animateMock = vi.fn();

vi.mock("motion/mini", () => ({
  animate: (...args: unknown[]) => animateMock(...args),
}));

describe("reduced-motion SSR", () => {
  it("keeps user-policy first markup independent of matchMedia", async () => {
    const { render } = await import("preact-render-to-string");
    const { useReducedMotion } = await import("../hooks/use-reduced-motion.js");
    const { useAnimateNumber } = await import("../value/use-animate-number.js");
    const { Motion } = await import("../motion/Motion.js");
    const { slideUp } = await import("../presets/index.js");

    const previousMatchMedia = globalThis.matchMedia;
    globalThis.matchMedia = (() => {
      throw new Error("matchMedia must not run during SSR");
    }) as typeof matchMedia;

    function NumberProbe() {
      const reduced = useReducedMotion({ policy: "user" });
      const value = useAnimateNumber(80, { from: 0, reducedMotion: "user" });
      return h("span", null, `${String(reduced)}:${String(value)}`);
    }

    try {
      expect(render(h(NumberProbe, null))).toBe("<span>false:0</span>");
      expect(
        render(
          h(
            Motion,
            {
              preset: slideUp,
              reducedMotion: "user",
            },
            "Panel",
          ),
        ),
      ).toMatch(/opacity:\s*0/);
      expect(animateMock).not.toHaveBeenCalled();
    } finally {
      globalThis.matchMedia = previousMatchMedia;
    }
  });
});
