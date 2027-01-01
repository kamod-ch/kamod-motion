/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { animateNumber } from "../index.js";

describe("animateNumber playback", () => {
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

  const advance = (ms: number) => {
    now += ms;
    vi.advanceTimersByTime(ms);
    flushWaitingFrames(now);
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

  it("exposes tween duration and time in seconds", () => {
    const controls = animateNumber({
      from: 0,
      to: 100,
      duration: 0.4,
      delay: 0.1,
      onUpdate: () => {},
    });
    activeControls.push(controls);

    expect(controls.duration).toBe(0.4);
    expect(controls.iterationDuration).toBe(0.5);
    expect(controls.time).toBe(0);
  });

  it("reports elapsed spring time and leaves spring duration unset", () => {
    const controls = animateNumber({
      from: 0,
      to: 100,
      type: "spring",
      onUpdate: () => {},
    });
    activeControls.push(controls);

    flushWaitingFrames(16);

    expect(controls.duration).toBe(0);
    expect(controls.iterationDuration).toBe(0);
    expect(controls.time).toBe(0);
    flushWaitingFrames(32);
    expect(controls.time).toBeCloseTo(0.016, 5);
  });

  it("holds the start value when paused before the first frame", async () => {
    const updates: number[] = [];
    let finishCount = 0;
    const controls = animateNumber({
      from: 0,
      to: 100,
      duration: 1,
      ease: (t) => t,
      onUpdate: (value) => updates.push(value),
      onComplete: () => {
        finishCount += 1;
      },
    });
    activeControls.push(controls);
    void controls.finished.then(
      () => {
        finishCount += 1;
      },
      () => {},
    );

    controls.pause();
    expect(controls.state).toBe("paused");
    expect(waitingFrameIds).toEqual([]);

    advance(400);
    expect(updates.at(-1)).toBe(0);

    controls.play();
    controls.play();
    expect(waitingFrameIds).toHaveLength(1);

    advance(400);
    expect(updates.at(-1)).toBeCloseTo(40, 5);

    advance(600);
    expect(updates.at(-1)).toBe(100);
    await expect(controls.finished).resolves.toBeUndefined();
    expect(finishCount).toBe(2);
  });

  it("freezes tween progress at 40 percent and resumes without catching up paused time", () => {
    const updates: number[] = [];
    const controls = animateNumber({
      from: 0,
      to: 100,
      duration: 1,
      ease: (t) => t,
      onUpdate: (value) => updates.push(value),
    });
    activeControls.push(controls);

    advance(400);
    expect(updates.at(-1)).toBeCloseTo(40, 5);

    controls.pause();
    controls.pause();
    const pausedValue = updates.at(-1);
    advance(300);
    expect(updates.at(-1)).toBe(pausedValue);
    expect(waitingFrameIds).toEqual([]);

    controls.play();
    advance(100);
    expect(updates.at(-1)).toBeCloseTo(50, 5);
    expect(updates.at(-1)).not.toBeCloseTo(80, 5);
  });

  it("remembers remaining delay when paused before the tween starts", () => {
    const updates: number[] = [];
    const controls = animateNumber({
      from: 0,
      to: 100,
      duration: 0.4,
      delay: 0.2,
      ease: (t) => t,
      onUpdate: (value) => updates.push(value),
    });
    activeControls.push(controls);

    advance(50);
    expect(updates).toEqual([]);

    controls.pause();
    advance(400);
    expect(updates).toEqual([]);
    expect(waitingFrameIds).toEqual([]);

    controls.play();
    advance(149);
    expect(updates).toEqual([]);

    advance(1);
    expect(updates[0]).toBe(0);

    advance(200);
    expect(updates.at(-1)).toBeCloseTo(50, 5);
  });

  it("ignores play and pause after completion", async () => {
    const updates: number[] = [];
    let completeCount = 0;
    const controls = animateNumber({
      from: 0,
      to: 20,
      duration: 0.032,
      ease: (t) => t,
      onUpdate: (value) => updates.push(value),
      onComplete: () => {
        completeCount += 1;
      },
    });
    activeControls.push(controls);

    advance(16);
    advance(32);
    expect(updates.at(-1)).toBe(20);
    expect(completeCount).toBe(1);

    controls.pause();
    controls.play();
    advance(32);

    expect(updates.at(-1)).toBe(20);
    expect(completeCount).toBe(1);
    expect(waitingFrameIds).toEqual([]);
    await expect(controls.finished).resolves.toBeUndefined();
  });

  it("aborts a paused animation without scheduling more work", async () => {
    const updates: number[] = [];
    const controls = animateNumber({
      from: 0,
      to: 100,
      duration: 1,
      ease: (t) => t,
      onUpdate: (value) => updates.push(value),
      onComplete: () => {
        throw new Error("onComplete must not run after stop during pause");
      },
    });
    activeControls.push(controls);

    advance(200);
    controls.pause();
    const pausedValue = updates.at(-1);
    controls.stop();
    controls.play();
    advance(400);

    expect(updates.at(-1)).toBe(pausedValue);
    expect(waitingFrameIds).toEqual([]);
    await expect(controls.finished).rejects.toThrow("animation stopped");
  });

  it("keeps a paused spring at its current position and velocity", () => {
    const samples: Array<{ value: number; velocity: number }> = [];
    const controls = animateNumber({
      from: 0,
      to: 100,
      type: "spring",
      onUpdate: (value, velocity = 0) => samples.push({ value, velocity }),
    });
    activeControls.push(controls);

    advance(16);
    advance(80);
    controls.pause();
    const paused = samples.at(-1)!;
    advance(160);
    expect(samples.at(-1)).toEqual(paused);

    controls.play();
    advance(16);
    const resumed = samples.at(-1)!;
    expect(resumed.value).not.toBe(paused.value);
    expect(Math.abs(resumed.value - paused.value)).toBeLessThan(20);
  });

  it("integrates the default spring from 0 to 100 at 16 ms and 64 ms", () => {
    const sample = (step: number) => {
      const values: number[] = [];
      const controls = animateNumber({
        from: 0,
        to: 100,
        type: "spring",
        onUpdate: (value) => values.push(value),
      });

      let timestamp = now;
      for (let index = 0; index < 200 && waitingFrameIds.length > 0; index += 1) {
        timestamp += step;
        flushWaitingFrames(timestamp);
      }

      controls.stop();
      return values;
    };

    const at16 = sample(16);
    now = 0;
    queuedFrames = new Map();
    waitingFrameIds = [];
    const at64 = sample(64);

    expect(at16.every((value) => Number.isFinite(value))).toBe(true);
    expect(at64.every((value) => Number.isFinite(value))).toBe(true);
    expect(at16.at(-1)).toBeCloseTo(100, 2);
    expect(at64.at(-1)).toBeCloseTo(100, 2);
    expect(Math.max(...at16)).toBeLessThan(101);
    expect(Math.max(...at64)).toBeLessThan(101);
    expect(Math.abs((at64.at(-1) ?? 0) - (at16.at(-1) ?? 0))).toBeLessThan(0.05);
  });

  it("still allows a deliberately underdamped spring to overshoot", () => {
    const values: number[] = [];
    const controls = animateNumber({
      from: 0,
      to: 100,
      type: "spring",
      spring: { stiffness: 180, damping: 8, mass: 1 },
      onUpdate: (value) => values.push(value),
    });
    activeControls.push(controls);

    let timestamp = now;
    for (let index = 0; index < 200 && waitingFrameIds.length > 0; index += 1) {
      timestamp += 16;
      flushWaitingFrames(timestamp);
    }

    expect(Math.max(...values)).toBeGreaterThan(100);
    expect(values.at(-1)).toBeCloseTo(100, 2);
  });
});
