/**
 * @vitest-environment jsdom
 */
import { act, cleanup, render } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAnimateNumber } from "../use-animate-number.js";

function NumberProbe({
  target,
  from,
  reducedMotion = "never",
}: {
  target: number;
  from?: number;
  reducedMotion?: "user" | "always" | "never";
}) {
  const value = useAnimateNumber(target, {
    from,
    duration: 0.4,
    ease: (t) => t,
    reducedMotion,
  });

  return <span data-testid="value">{String(value)}</span>;
}

const readValue = (container: Element) =>
  Number(container.querySelector("[data-testid=value]")?.textContent);

describe("useAnimateNumber", () => {
  let now = 0;
  let nextFrameId = 1;
  let queuedFrames = new Map<number, FrameRequestCallback>();
  let waitingFrameIds: number[] = [];

  const flushWaitingFrames = (timestamp: number) => {
    now = timestamp;
    const frameIds = waitingFrameIds;
    waitingFrameIds = [];

    for (const frameId of frameIds) {
      const callback = queuedFrames.get(frameId);
      if (!callback) {
        continue;
      }

      queuedFrames.delete(frameId);
      callback(timestamp);
    }
  };

  beforeEach(() => {
    now = 0;
    nextFrameId = 1;
    queuedFrames = new Map();
    waitingFrameIds = [];

    vi.useFakeTimers();
    vi.spyOn(performance, "now").mockImplementation(() => now);
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      const frameId = nextFrameId;
      nextFrameId += 1;
      queuedFrames.set(frameId, callback);
      waitingFrameIds.push(frameId);
      return frameId;
    });
    vi.stubGlobal("cancelAnimationFrame", (frameId: number) => {
      queuedFrames.delete(frameId);
      waitingFrameIds = waitingFrameIds.filter((waitingId) => waitingId !== frameId);
    });
  });

  afterEach(() => {
    cleanup();
    queuedFrames.clear();
    waitingFrameIds = [];
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it("continues from the last drawn value when the target changes mid-flight", () => {
    const { container, rerender } = render(<NumberProbe target={100} from={100} />);

    expect(readValue(container)).toBe(100);

    rerender(<NumberProbe target={300} from={100} />);
    act(() => {
      flushWaitingFrames(100);
    });
    const afterFirstLeg = readValue(container);

    expect(afterFirstLeg).toBeGreaterThan(100);
    expect(afterFirstLeg).toBeLessThan(300);

    rerender(<NumberProbe target={50} from={100} />);
    const afterRetarget = readValue(container);

    expect(afterRetarget).toBe(afterFirstLeg);

    act(() => {
      flushWaitingFrames(200);
    });
    const towardFifty = readValue(container);

    expect(towardFifty).toBeLessThan(afterFirstLeg);
    expect(towardFifty).toBeGreaterThan(50);

    act(() => {
      flushWaitingFrames(600);
    });

    expect(readValue(container)).toBe(50);
    expect(waitingFrameIds).toEqual([]);
  });

  it("does not write stale values after unmount or a late frame", () => {
    const { container, unmount } = render(<NumberProbe target={300} from={100} />);

    act(() => {
      flushWaitingFrames(100);
    });
    const drawn = readValue(container);
    const lateCallbacks = [...queuedFrames.values()];

    unmount();

    act(() => {
      for (const callback of lateCallbacks) {
        callback(200);
      }
    });

    expect(drawn).toBeGreaterThan(100);
    expect(container.querySelector("[data-testid=value]")).toBeNull();
    expect(waitingFrameIds).toEqual([]);
  });

  it("jumps to the target when reduced motion is always on", () => {
    const { container } = render(<NumberProbe target={80} from={0} reducedMotion="always" />);

    expect(readValue(container)).toBe(80);
    expect(waitingFrameIds).toEqual([]);
  });
});
