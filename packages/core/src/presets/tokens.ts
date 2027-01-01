/** Generated from tokens.source.json. Do not edit. */
export const MOTION_TOKEN_VERSION = 1 as const;

/** Convert token milliseconds to preset seconds. */
export function msToSeconds(durationMs: number): number {
  return durationMs / 1000;
}

export const motionDurationMs = {
  instant: 0,
  fast: 150,
  default: 250,
  slow: 400,
  deliberate: 600,
} as const;

export const motionDurationSeconds = {
  instant: msToSeconds(motionDurationMs.instant),
  fast: msToSeconds(motionDurationMs.fast),
  default: msToSeconds(motionDurationMs.default),
  slow: msToSeconds(motionDurationMs.slow),
  deliberate: msToSeconds(motionDurationMs.deliberate),
} as const;

export const motionRoleDurationMs = {
  number: 300,
  data: 350,
} as const;

export const motionRoleDurationSeconds = {
  number: msToSeconds(motionRoleDurationMs.number),
  data: msToSeconds(motionRoleDurationMs.data),
} as const;

export const motionEase = {
  standard: [0.4, 0, 0.2, 1],
  enter: [0, 0, 0.2, 1],
  exit: [0.4, 0, 1, 1],
  emphasized: [0.2, 0, 0, 1],
} as const;
