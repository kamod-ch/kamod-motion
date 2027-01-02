import type { KamodKeyframes } from "../types.js";

const TRANSFORM_ORDER = [
  "x",
  "y",
  "z",
  "translateX",
  "translateY",
  "translateZ",
  "scale",
  "scaleX",
  "scaleY",
  "scaleZ",
  "rotate",
  "rotateX",
  "rotateY",
  "rotateZ",
  "skewX",
  "skewY",
] as const;

type TransformKey = (typeof TRANSFORM_ORDER)[number];

const TRANSFORM_KEYS = new Set<string>(TRANSFORM_ORDER);

const PX_KEYS = new Set<string>(["x", "y", "z", "translateX", "translateY", "translateZ"]);
const DEG_KEYS = new Set<string>(["rotate", "rotateX", "rotateY", "rotateZ", "skewX", "skewY"]);

function isTransformKey(key: string): key is TransformKey {
  return TRANSFORM_KEYS.has(key);
}

function withUnit(key: TransformKey, value: string | number): string {
  if (typeof value !== "number") {
    return value;
  }

  if (PX_KEYS.has(key)) {
    return `${value}px`;
  }

  if (DEG_KEYS.has(key)) {
    return `${value}deg`;
  }

  return String(value);
}

function transformFunction(key: TransformKey, value: string | number): string {
  const resolved = withUnit(key, value);

  if (key === "x") {
    return `translateX(${resolved})`;
  }

  if (key === "y") {
    return `translateY(${resolved})`;
  }

  if (key === "z") {
    return `translateZ(${resolved})`;
  }

  return `${key}(${resolved})`;
}

function readKeyframe(
  value: KamodKeyframes[keyof KamodKeyframes] | undefined,
  index: number,
): string | number | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (Array.isArray(value)) {
    return (value[index] ?? value.at(-1) ?? undefined) as string | number | null | undefined;
  }

  return value as string | number | null | undefined;
}

function keyframeLength(value: KamodKeyframes[keyof KamodKeyframes] | undefined): number {
  return Array.isArray(value) ? value.length : 1;
}

function composeTransform(
  keyframes: KamodKeyframes,
  keys: TransformKey[],
  index: number,
): string | null {
  const parts: string[] = [];
  const existing = readKeyframe(keyframes.transform, index);

  if (existing === null) {
    return null;
  }

  if (existing !== undefined) {
    parts.push(String(existing));
  }

  for (const key of keys) {
    const value = readKeyframe(keyframes[key], index);
    if (value === undefined) {
      continue;
    }

    if (value === null) {
      return null;
    }

    parts.push(transformFunction(key, value));
  }

  return parts.join(" ");
}

/**
 * `motion/mini` animates each key as a CSS property. Shorthands such as `y`
 * and `scale` never become `transform`, so this composes them first.
 */
export function toMiniKeyframes(keyframes: KamodKeyframes): KamodKeyframes {
  const transformKeys = TRANSFORM_ORDER.filter((key) => keyframes[key] !== undefined);

  if (transformKeys.length === 0) {
    return keyframes;
  }

  const next: Record<string, unknown> = {};
  let frames = 1;
  let usesArray = Array.isArray(keyframes.transform);

  for (const [key, value] of Object.entries(keyframes)) {
    if (!isTransformKey(key)) {
      next[key] = value;
    }

    frames = Math.max(frames, keyframeLength(value));
    usesArray = usesArray || Array.isArray(value);
  }

  for (const key of transformKeys) {
    frames = Math.max(frames, keyframeLength(keyframes[key]));
    usesArray = usesArray || Array.isArray(keyframes[key]);
  }

  if (!usesArray) {
    const transform = composeTransform(keyframes, transformKeys, 0);
    if (transform === null) {
      return keyframes;
    }

    next.transform = transform;
    return next as KamodKeyframes;
  }

  const transform: Array<string | null> = [];
  for (let index = 0; index < frames; index += 1) {
    transform.push(composeTransform(keyframes, transformKeys, index));
  }

  if (transform.some((value) => value === null)) {
    return keyframes;
  }

  next.transform = transform;
  return next as KamodKeyframes;
}
