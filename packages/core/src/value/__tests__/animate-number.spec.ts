/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { animateNumber } from "../animate-number.js";
import { easeOutCubic } from "../easing.js";

describe("animateNumber", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      return setTimeout(() => callback(performance.now()), 16) as unknown as number;
    });
    vi.stubGlobal("cancelAnimationFrame", (handle: number) => {
      clearTimeout(handle);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("animates toward the target value", () => {
    const updates: number[] = [];

    animateNumber({
      from: 0,
      to: 100,
      duration: 0.2,
      ease: easeOutCubic,
      onUpdate: (value) => updates.push(value),
    });

    vi.runAllTimers();

    expect(updates.length).toBeGreaterThan(1);
    expect(updates.at(-1)).toBeCloseTo(100, 1);
  });

  it("applies reduced motion immediately", async () => {
    const updates: number[] = [];
    let completed = false;

    const controls = animateNumber({
      from: 0,
      to: 42,
      reducedMotion: true,
      onUpdate: (value) => updates.push(value),
      onComplete: () => {
        completed = true;
      },
    });

    expect(updates).toEqual([42]);
    expect(completed).toBe(true);
    await expect(controls.finished).resolves.toBeUndefined();
  });

  it("cleans up before completion when stopped", async () => {
    const updates: number[] = [];

    const controls = animateNumber({
      from: 0,
      to: 100,
      duration: 1,
      onUpdate: (value) => updates.push(value),
      onComplete: () => {
        throw new Error("onComplete must not run after stop");
      },
    });

    vi.advanceTimersByTime(50);
    controls.stop();
    const beforeStop = updates.length;
    vi.runAllTimers();
    expect(updates.length).toBe(beforeStop);
    await expect(controls.finished).rejects.toThrow("animation stopped");
  });

  it("jumps to the target when completed", () => {
    const updates: number[] = [];
    let completed = false;

    const controls = animateNumber({
      from: 0,
      to: 80,
      duration: 2,
      onUpdate: (value) => updates.push(value),
      onComplete: () => {
        completed = true;
      },
    });

    controls.complete();

    expect(updates.at(-1)).toBe(80);
    expect(completed).toBe(true);
    expect(controls.state).toBe("finished");
  });

  it("resolves finished after complete and keeps the target", async () => {
    const updates: number[] = [];
    const controls = animateNumber({
      from: 0,
      to: 40,
      duration: 1,
      onUpdate: (value) => updates.push(value),
    });

    controls.complete();

    expect(updates.at(-1)).toBe(40);
    expect(controls.state).toBe("finished");
    await expect(controls.finished).resolves.toBeUndefined();
  });

  it("rejects finished after cancel the same way as stop", async () => {
    const controls = animateNumber({
      from: 0,
      to: 40,
      duration: 1,
      onUpdate: () => {},
      onComplete: () => {
        throw new Error("onComplete must not run after cancel");
      },
    });

    controls.cancel();

    expect(controls.state).toBe("finished");
    await expect(controls.finished).rejects.toThrow("animation stopped");
  });

  it("keeps the first terminal outcome when stop and complete are repeated", async () => {
    const completed: number[] = [];
    const stopped = animateNumber({
      from: 0,
      to: 10,
      duration: 1,
      onUpdate: () => {},
      onComplete: () => {
        completed.push(1);
      },
    });

    stopped.stop();
    stopped.stop();
    stopped.cancel();
    stopped.complete();

    expect(completed).toEqual([]);
    await expect(stopped.finished).rejects.toThrow("animation stopped");

    const finished = animateNumber({
      from: 0,
      to: 10,
      duration: 1,
      onUpdate: () => {},
      onComplete: () => {
        completed.push(2);
      },
    });

    finished.complete();
    finished.complete();
    finished.stop();
    finished.cancel();

    expect(completed).toEqual([2]);
    await expect(finished.finished).resolves.toBeUndefined();
  });

  describe("early animation frame timestamps", () => {
    const startNow = 100;
    const frameTimestamps = [84, 100, 300, 500] as const;
    let nextFrameId = 1;
    let queuedFrames = new Map<number, FrameRequestCallback>();
    let waitingFrameIds: number[] = [];
    let activeControls: Array<ReturnType<typeof animateNumber>> = [];

    const flushWaitingFrames = (timestamp: number) => {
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
      nextFrameId = 1;
      queuedFrames = new Map();
      waitingFrameIds = [];
      activeControls = [];

      vi.useFakeTimers();
      vi.spyOn(performance, "now").mockReturnValue(startNow);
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
      for (const controls of activeControls) {
        controls.stop();
      }

      queuedFrames.clear();
      waitingFrameIds = [];
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
      vi.clearAllTimers();
      vi.useRealTimers();
    });

    it.each([
      [0, 25998],
      [25998, 0],
      [-10, -50],
    ] as const)(
      "keeps tween updates between %s and %s when the first frame timestamp is early",
      (from, to) => {
        const updates: number[] = [];
        let completeCount = 0;
        const min = Math.min(from, to);
        const max = Math.max(from, to);
        const direction = Math.sign(to - from);

        const controls = animateNumber({
          from,
          to,
          duration: 0.4,
          onUpdate: (value) => updates.push(value),
          onComplete: () => {
            completeCount += 1;
          },
        });
        activeControls.push(controls);

        for (const timestamp of frameTimestamps) {
          flushWaitingFrames(timestamp);
        }

        expect(updates.length).toBeGreaterThan(1);

        for (const value of updates) {
          expect(Number.isFinite(value)).toBe(true);
          expect(value).toBeGreaterThanOrEqual(min);
          expect(value).toBeLessThanOrEqual(max);
        }

        for (let index = 1; index < updates.length; index += 1) {
          const delta = updates[index]! - updates[index - 1]!;
          expect(delta * direction).toBeGreaterThanOrEqual(0);
        }

        expect(updates.at(-1)).toBe(to);
        expect(completeCount).toBe(1);
        expect(waitingFrameIds).toEqual([]);
        expect(queuedFrames.size).toBe(0);
      },
    );
  });

  describe("tween completion and callback cleanup", () => {
    let now = 0;
    let nextFrameId = 1;
    let queuedFrames = new Map<number, FrameRequestCallback>();
    let waitingFrameIds: number[] = [];
    let activeControls: Array<ReturnType<typeof animateNumber>> = [];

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
      activeControls = [];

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
      for (const controls of activeControls) {
        controls.stop();
      }

      queuedFrames.clear();
      waitingFrameIds = [];
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
      vi.clearAllTimers();
      vi.useRealTimers();
    });

    it("emits the tween target once when the last tick already reached it", () => {
      const updates: number[] = [];
      const events: string[] = [];
      const controls = animateNumber({
        from: 0,
        to: 100,
        duration: 0.032,
        ease: (t) => t,
        onUpdate: (value) => {
          updates.push(value);
          events.push(`update:${value}`);
        },
        onComplete: () => {
          events.push("complete");
        },
      });
      activeControls.push(controls);

      flushWaitingFrames(16);
      flushWaitingFrames(32);

      expect(updates.at(-1)).toBe(100);
      expect(updates.filter((value) => value === 100)).toHaveLength(1);
      expect(events.at(-1)).toBe("complete");
      expect(waitingFrameIds).toEqual([]);
    });

    it("completes a tween with identical start and target without scheduling frames", async () => {
      const events: string[] = [];
      const controls = animateNumber({
        from: 50,
        to: 50,
        duration: 0.4,
        onUpdate: (value) => events.push(`update:${value}`),
        onComplete: () => events.push("complete"),
      });
      activeControls.push(controls);

      expect(events).toEqual(["update:50", "complete"]);
      expect(waitingFrameIds).toEqual([]);
      await expect(controls.finished).resolves.toBeUndefined();
    });

    it("honors delay before completing a tween with identical start and target", async () => {
      const events: string[] = [];
      const controls = animateNumber({
        from: 12,
        to: 12,
        duration: 0.4,
        delay: 0.1,
        onUpdate: (value) => events.push(`update:${value}`),
        onComplete: () => events.push("complete"),
      });
      activeControls.push(controls);

      expect(events).toEqual([]);
      expect(waitingFrameIds).toEqual([]);

      vi.advanceTimersByTime(100);

      expect(events).toEqual(["update:12", "complete"]);
      expect(waitingFrameIds).toEqual([]);
      await expect(controls.finished).resolves.toBeUndefined();
    });

    it("keeps a spring running when start and target match but velocity is set", () => {
      const updates: number[] = [];
      const controls = animateNumber({
        from: 10,
        to: 10,
        type: "spring",
        velocity: 80,
        onUpdate: (value) => updates.push(value),
      });
      activeControls.push(controls);

      flushWaitingFrames(0);
      flushWaitingFrames(16);

      expect(updates.length).toBeGreaterThan(1);
      expect(updates.some((value) => value !== 10)).toBe(true);
      expect(waitingFrameIds.length).toBeGreaterThan(0);
    });

    it("does not schedule another frame after stop from onUpdate", async () => {
      const holder: { current?: ReturnType<typeof animateNumber> } = {};
      const updates: number[] = [];
      holder.current = animateNumber({
        from: 0,
        to: 100,
        duration: 1,
        ease: (t) => t,
        onUpdate: (value) => {
          updates.push(value);
          if (value > 0) {
            holder.current?.stop();
          }
        },
        onComplete: () => {
          throw new Error("onComplete must not run after stop from onUpdate");
        },
      });
      activeControls.push(holder.current);

      flushWaitingFrames(16);

      expect(updates.at(-1)).toBeGreaterThan(0);
      expect(waitingFrameIds).toEqual([]);
      expect(queuedFrames.size).toBe(0);
      await expect(holder.current.finished).rejects.toThrow("animation stopped");
    });

    it("does not schedule another frame after complete from onUpdate", async () => {
      const holder: { current?: ReturnType<typeof animateNumber> } = {};
      const events: string[] = [];
      holder.current = animateNumber({
        from: 0,
        to: 100,
        duration: 1,
        ease: (t) => t,
        onUpdate: (value) => {
          events.push(`update:${value}`);
          if (value > 0 && value < 100) {
            holder.current?.complete();
          }
        },
        onComplete: () => events.push("complete"),
      });
      activeControls.push(holder.current);

      flushWaitingFrames(16);

      expect(events.at(-1)).toBe("complete");
      expect(events.filter((event) => event === "complete")).toHaveLength(1);
      expect(waitingFrameIds).toEqual([]);
      await expect(holder.current.finished).resolves.toBeUndefined();
    });

    it("ignores a late frame callback after stop", async () => {
      const updates: number[] = [];
      const controls = animateNumber({
        from: 0,
        to: 100,
        duration: 1,
        onUpdate: (value) => updates.push(value),
        onComplete: () => {
          throw new Error("onComplete must not run after stop");
        },
      });
      activeControls.push(controls);

      const lateCallbacks = [...queuedFrames.values()];
      controls.stop();
      const beforeLate = updates.length;

      for (const callback of lateCallbacks) {
        callback(16);
      }

      expect(updates.length).toBe(beforeLate);
      expect(waitingFrameIds).toEqual([]);
      await expect(controls.finished).rejects.toThrow("animation stopped");
    });
  });
});
