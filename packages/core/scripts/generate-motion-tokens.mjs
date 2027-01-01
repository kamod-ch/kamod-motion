import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = resolve(packageRoot, "src/presets/tokens.source.json");
const cssPath = resolve(packageRoot, "src/presets/tokens.css");
const tsPath = resolve(packageRoot, "src/presets/tokens.ts");

const DURATION_KEYS = ["instant", "fast", "default", "slow", "deliberate"];
const ROLE_KEYS = ["number", "data"];
const EASING_KEYS = ["standard", "enter", "exit", "emphasized"];

function fail(message) {
  throw new Error(`motion token source: ${message}`);
}

function assertNumber(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    fail(`${label} must be a finite number`);
  }
}

function readSource() {
  const source = JSON.parse(readFileSync(sourcePath, "utf8"));

  if (source.version !== 1) {
    fail(`unsupported version ${String(source.version)}`);
  }

  for (const key of DURATION_KEYS) {
    assertNumber(source.durationsMs?.[key], `durationsMs.${key}`);
  }

  for (const key of ROLE_KEYS) {
    assertNumber(source.rolesMs?.[key], `rolesMs.${key}`);
  }

  for (const key of EASING_KEYS) {
    const curve = source.easings?.[key];
    if (!Array.isArray(curve) || curve.length !== 4) {
      fail(`easings.${key} must be a cubic-bezier tuple`);
    }
    curve.forEach((point, index) => assertNumber(point, `easings.${key}[${index}]`));
  }

  return source;
}

function formatCurve(curve) {
  return curve.join(", ");
}

function formatTsCurve(curve) {
  return `[${curve.join(", ")}]`;
}

function renderCss(source) {
  const durationLines = DURATION_KEYS.map(
    (key) => `  --kamod-motion-duration-${key}: ${source.durationsMs[key]}ms;`,
  );
  const easingLines = EASING_KEYS.map(
    (key) => `  --kamod-motion-ease-${key}: cubic-bezier(${formatCurve(source.easings[key])});`,
  );

  return `:root {
${durationLines.join("\n")}

${easingLines.join("\n")}
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --kamod-motion-duration-fast: var(--kamod-motion-duration-instant);
    --kamod-motion-duration-default: var(--kamod-motion-duration-instant);
    --kamod-motion-duration-slow: var(--kamod-motion-duration-instant);
    --kamod-motion-duration-deliberate: var(--kamod-motion-duration-instant);
  }
}
`;
}

function renderTs(source) {
  const durationMsLines = DURATION_KEYS.map((key) => `  ${key}: ${source.durationsMs[key]},`);
  const durationSecondsLines = DURATION_KEYS.map(
    (key) => `  ${key}: msToSeconds(motionDurationMs.${key}),`,
  );
  const roleMsLines = ROLE_KEYS.map((key) => `  ${key}: ${source.rolesMs[key]},`);
  const roleSecondsLines = ROLE_KEYS.map(
    (key) => `  ${key}: msToSeconds(motionRoleDurationMs.${key}),`,
  );
  const easingLines = EASING_KEYS.map((key) => `  ${key}: ${formatTsCurve(source.easings[key])},`);

  return `/** Generated from tokens.source.json. Do not edit. */
export const MOTION_TOKEN_VERSION = ${source.version} as const;

/** Convert token milliseconds to preset seconds. */
export function msToSeconds(durationMs: number): number {
  return durationMs / 1000;
}

export const motionDurationMs = {
${durationMsLines.join("\n")}
} as const;

export const motionDurationSeconds = {
${durationSecondsLines.join("\n")}
} as const;

export const motionRoleDurationMs = {
${roleMsLines.join("\n")}
} as const;

export const motionRoleDurationSeconds = {
${roleSecondsLines.join("\n")}
} as const;

export const motionEase = {
${easingLines.join("\n")}
} as const;
`;
}

function writeOrCheck(path, next, check) {
  let current = "";
  try {
    current = readFileSync(path, "utf8");
  } catch {
    current = "";
  }

  if (current === next) {
    return false;
  }

  if (check) {
    fail(`${path} is out of date; run pnpm generate:tokens`);
  }

  writeFileSync(path, next);
  return true;
}

const check = process.argv.includes("--check");
const source = readSource();
const cssChanged = writeOrCheck(cssPath, renderCss(source), check);
const tsChanged = writeOrCheck(tsPath, renderTs(source), check);

if (check) {
  console.log("motion tokens are up to date");
} else if (cssChanged || tsChanged) {
  console.log("generated motion tokens");
} else {
  console.log("motion tokens already up to date");
}
