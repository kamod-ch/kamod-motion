import type { KamodAnimationControls } from "../types.js";
import { isBrowser } from "../utils/env.js";
import { resolveEase } from "./easing.js";
import {
  createMutableValueControls,
  createResolvedValueControls,
} from "./create-value-controls.js";
import type { AnimateNumberOptions, SpringConfig } from "./types.js";

/** Number role: 300ms. Shared UI presets stay on the 250ms default scale. */
const DEFAULT_DURATION = 0.3;
const DEFAULT_SPRING: SpringConfig = { stiffness: 180, damping: 24, mass: 1 };

function springStep(
  current: number,
  target: number,
  velocity: number,
  stiffness: number,
  damping: number,
  mass: number,
  delta: number,
) {
  const springForce = -stiffness * (current - target);
  const dampingForce = -damping * velocity;
  const acceleration = (springForce + dampingForce) / mass;
  const nextVelocity = velocity + acceleration * delta;
  const nextValue = current + nextVelocity * delta;

  return { value: nextValue, velocity: nextVelocity };
}

const MAX_SPRING_SECONDS = 8;
const MAX_SPRING_FRAME_SECONDS = 0.064;
const SPRING_SUBSTEP_SECONDS = 0.016;

function isSpringSettled(
  current: number,
  target: number,
  velocity: number,
  restDelta: number,
  restSpeed: number,
) {
  return Math.abs(target - current) <= restDelta && Math.abs(velocity) <= restSpeed;
}

/**
 * Imperative numeric animation for counters, ticks, and data labels.
 * Uses a lightweight rAF driver — no hybrid Motion engine required.
 *
 * Playback units follow Motion: `time`, `duration` and `iterationDuration` are
 * seconds, `startTime` is milliseconds. A spring has no fixed duration, so
 * `duration` stays 0 and only elapsed `time` is reported.
 */
export function animateNumber(options: AnimateNumberOptions): KamodAnimationControls {
  const {
    from = 0,
    to,
    duration = DEFAULT_DURATION,
    type = "tween",
    ease,
    spring = DEFAULT_SPRING,
    delay = 0,
    velocity: initialVelocity = 0,
    onUpdate,
    onComplete,
    reducedMotion = false,
  } = options;

  if (!isBrowser() || reducedMotion) {
    onUpdate(to);
    onComplete?.();
    return createResolvedValueControls();
  }

  const controls = createMutableValueControls();
  const tweenDuration = Math.max(duration, 0);
  const delaySeconds = Math.max(delay, 0);
  let frameId = 0;
  let delayTimeout: ReturnType<typeof setTimeout> | undefined;
  let cancelled = false;
  let settled = false;
  let paused = false;
  let started = false;
  let delayRemainingMs = delaySeconds * 1000;
  let delayStartedAt = 0;
  let tweenStartTime = 0;
  let tweenElapsedMs = 0;
  let resumeDriver: (() => void) | undefined;

  controls.duration = type === "spring" ? 0 : tweenDuration;
  controls.iterationDuration = type === "spring" ? 0 : tweenDuration + delaySeconds;
  controls.time = 0;
  controls.startTime = null;

  const cleanup = () => {
    if (frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    if (delayTimeout) {
      clearTimeout(delayTimeout);
      delayTimeout = undefined;
    }
  };

  const finish = (emitTarget = true) => {
    if (cancelled || settled) {
      return;
    }

    settled = true;
    paused = false;
    cleanup();
    if (emitTarget) {
      onUpdate(to, 0);
    }
    onComplete?.();
    controls.finish();
  };

  const stop = () => {
    if (cancelled || settled) {
      return;
    }

    cancelled = true;
    paused = false;
    cleanup();
    controls.abort();
  };

  const pause = () => {
    if (cancelled || settled || paused) {
      return;
    }

    paused = true;
    controls.state = "paused";

    if (delayTimeout) {
      delayRemainingMs = Math.max(0, delayRemainingMs - (performance.now() - delayStartedAt));
    }

    if (started && type !== "spring") {
      tweenElapsedMs = Math.max(0, performance.now() - tweenStartTime);
      controls.time = tweenElapsedMs / 1000;
    }

    cleanup();
  };

  const play = () => {
    if (cancelled || settled || !paused) {
      return;
    }

    paused = false;
    controls.state = "running";

    if (!started && delayRemainingMs > 0) {
      scheduleDelay();
      return;
    }

    resumeDriver?.();
  };

  const scheduleFrame = (tick: FrameRequestCallback) => {
    frameId = requestAnimationFrame(tick);
  };

  controls.stop = stop;
  controls.cancel = stop;
  controls.complete = finish;
  controls.pause = pause;
  controls.play = play;

  const runTween = (startTime: number) => {
    const easing = resolveEase(ease);
    const durationMs = tweenDuration * 1000;
    tweenStartTime = startTime;
    started = true;
    controls.startTime = startTime;

    const tick = (now: number) => {
      if (cancelled || settled || paused) {
        return;
      }

      const elapsed = now - tweenStartTime;
      tweenElapsedMs = elapsed;
      controls.time = Math.max(0, elapsed) / 1000;
      const progress = durationMs === 0 ? 1 : Math.max(0, Math.min(elapsed / durationMs, 1));
      const eased = easing(progress);
      const value = from + (to - from) * eased;
      onUpdate(value, 0);

      if (cancelled || settled || paused) {
        return;
      }

      if (progress >= 1) {
        controls.time = tweenDuration;
        finish(value !== to);
        return;
      }

      scheduleFrame(tick);
    };

    resumeDriver = () => {
      tweenStartTime = performance.now() - tweenElapsedMs;
      scheduleFrame(tick);
    };

    if (from === to) {
      onUpdate(to, 0);
      if (!cancelled && !settled) {
        finish(false);
      }
      return;
    }

    onUpdate(from, 0);
    if (cancelled || settled || paused) {
      return;
    }
    scheduleFrame(tick);
  };

  const runSpring = () => {
    const stiffness = spring.stiffness ?? DEFAULT_SPRING.stiffness!;
    const damping = spring.damping ?? DEFAULT_SPRING.damping!;
    const mass = spring.mass ?? DEFAULT_SPRING.mass!;
    const restDelta = spring.restDelta ?? 0.001;
    const restSpeed = spring.restSpeed ?? 0.01;
    let current = from;
    let velocity = initialVelocity;
    let previousTime: number | undefined;
    let elapsed = 0;
    started = true;
    controls.startTime = performance.now();

    const tick = (now: number) => {
      if (cancelled || settled || paused) {
        return;
      }

      const delta =
        previousTime === undefined
          ? 0
          : Math.min((now - previousTime) / 1000, MAX_SPRING_FRAME_SECONDS);
      previousTime = now;
      elapsed += delta;
      controls.time = elapsed;

      if (delta > 0) {
        let remaining = delta;
        while (remaining > 0) {
          const stepSize = Math.min(SPRING_SUBSTEP_SECONDS, remaining);
          const step = springStep(current, to, velocity, stiffness, damping, mass, stepSize);
          current = step.value;
          velocity = step.velocity;
          remaining -= stepSize;
        }
        onUpdate(current, velocity);
      } else {
        onUpdate(from, velocity);
      }

      if (cancelled || settled || paused) {
        return;
      }

      if (
        isSpringSettled(current, to, velocity, restDelta, restSpeed) ||
        elapsed >= MAX_SPRING_SECONDS
      ) {
        finish();
        return;
      }

      scheduleFrame(tick);
    };

    resumeDriver = () => {
      previousTime = performance.now();
      scheduleFrame(tick);
    };

    scheduleFrame(tick);
  };

  const start = () => {
    delayRemainingMs = 0;
    if (type === "spring") {
      runSpring();
      return;
    }

    runTween(performance.now());
  };

  const scheduleDelay = () => {
    delayStartedAt = performance.now();
    delayTimeout = setTimeout(start, delayRemainingMs);
  };

  resumeDriver = start;

  if (delayRemainingMs > 0) {
    scheduleDelay();
  } else {
    start();
  }

  return controls;
}
