import { describe, expect, it } from "vitest";
import { toMiniKeyframes } from "../to-mini-keyframes.js";

describe("toMiniKeyframes", () => {
  it("leaves opacity and SVG metrics unchanged", () => {
    expect(toMiniKeyframes({ opacity: [0, 1], pathLength: [0, 1] })).toEqual({
      opacity: [0, 1],
      pathLength: [0, 1],
    });
  });

  it("composes slide and scale shorthands into transform", () => {
    expect(toMiniKeyframes({ opacity: 1, y: 0, scale: 1 })).toEqual({
      opacity: 1,
      transform: "translateY(0px) scale(1)",
    });
  });

  it("keeps paired transform keyframes aligned", () => {
    expect(toMiniKeyframes({ opacity: [0, 1], y: [16, 0] })).toEqual({
      opacity: [0, 1],
      transform: ["translateY(16px)", "translateY(0px)"],
    });
  });
});
