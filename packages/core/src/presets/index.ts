import type { KamodKeyframes, KamodTransition } from "../types.js";
import { motionDurationSeconds, motionEase } from "./tokens.js";

export {
  MOTION_TOKEN_VERSION,
  motionDurationMs,
  motionDurationSeconds,
  motionEase,
  motionRoleDurationMs,
  motionRoleDurationSeconds,
  msToSeconds,
} from "./tokens.js";

export interface Preset {
  readonly initial?: KamodKeyframes;
  readonly animate: KamodKeyframes;
  readonly exit?: KamodKeyframes;
  readonly transition?: KamodTransition;
  /** Exit timing. `Motion` uses this while Presence is exiting. */
  readonly exitTransition?: KamodTransition;
  /** Spatial fallback when prefers-reduced-motion is active. */
  readonly reduced?: Preset;
}

const enterTransition: KamodTransition = {
  duration: motionDurationSeconds.default,
  ease: motionEase.enter,
};

const exitTransition: KamodTransition = {
  duration: motionDurationSeconds.fast,
  ease: motionEase.exit,
};

const fadeOnly: Preset = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: enterTransition,
  exitTransition,
} as const;

export const fade: Preset = fadeOnly;

export const scale: Preset = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 0.95 },
  transition: enterTransition,
  exitTransition,
  reduced: fadeOnly,
} as const;

export const slideUp: Preset = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 16 },
  transition: enterTransition,
  exitTransition,
  reduced: fadeOnly,
} as const;

export const slideDown: Preset = {
  initial: { opacity: 0, y: -16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -16 },
  transition: enterTransition,
  exitTransition,
  reduced: fadeOnly,
} as const;

export const slideLeft: Preset = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 16 },
  transition: enterTransition,
  exitTransition,
  reduced: fadeOnly,
} as const;

export const slideRight: Preset = {
  initial: { opacity: 0, x: -16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -16 },
  transition: enterTransition,
  exitTransition,
  reduced: fadeOnly,
} as const;

/** Returns a transition delay function for mini-engine staggered sequences. */
export function stagger(interval = 0.05, startDelay = 0) {
  return (index: number) => startDelay + index * interval;
}

export function resolvePreset(preset: Preset, reducedMotion: boolean): Preset {
  if (reducedMotion && preset.reduced) {
    return preset.reduced;
  }

  return preset;
}

export const motionPresets = {
  fade,
  scale,
  slideUp,
  slideDown,
  slideLeft,
  slideRight,
  stagger,
  resolvePreset,
} as const;
