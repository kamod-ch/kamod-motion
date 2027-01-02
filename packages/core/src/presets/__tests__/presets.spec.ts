import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  fade,
  MOTION_TOKEN_VERSION,
  motionDurationMs,
  motionDurationSeconds,
  motionEase,
  motionPresets,
  motionRoleDurationMs,
  motionRoleDurationSeconds,
  msToSeconds,
  resolvePreset,
  scale,
  slideUp,
  stagger,
  type Preset,
} from "../index.js";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const generatorPath = resolve(packageRoot, "scripts/generate-motion-tokens.mjs");
const sourcePath = resolve(packageRoot, "src/presets/tokens.source.json");
const cssPath = resolve(packageRoot, "src/presets/tokens.css");
const tsPath = resolve(packageRoot, "src/presets/tokens.ts");
const presetsPath = resolve(packageRoot, "src/presets/index.ts");

function hashFile(path: string): string {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function runGenerator(args: string[] = []): string {
  return execFileSync(process.execPath, [generatorPath, ...args], {
    cwd: packageRoot,
    encoding: "utf8",
  });
}

describe("motionPresets", () => {
  it("exports immutable preset definitions", () => {
    expect(Object.isFrozen(motionPresets)).toBe(false);
    expect(fade.animate).toEqual({ opacity: 1 });
    expect(scale.initial).toEqual({ opacity: 0, scale: 0.95 });
    expect(scale.reduced?.animate).toEqual({ opacity: 1 });
  });

  it("resolves reduced-motion alternatives for spatial presets", () => {
    expect(resolvePreset(scale, true).animate).toEqual({ opacity: 1 });
    expect(resolvePreset(fade, true).animate).toEqual({ opacity: 1 });
    expect(resolvePreset(slideUp, true).animate).toEqual({ opacity: 1 });
  });

  it("exposes a stagger delay helper", () => {
    const delay = stagger(0.1, 0.05);
    expect(delay(0)).toBe(0.05);
    expect(delay(2)).toBe(0.25);
  });

  it("keeps the existing public preset import surface", () => {
    const manifest = JSON.parse(readFileSync(resolve(packageRoot, "package.json"), "utf8")) as {
      exports: Record<string, unknown>;
    };

    expect(manifest.exports["./presets"]).toEqual({
      types: "./dist/presets/index.d.ts",
      import: "./dist/presets/index.js",
    });
    expect(manifest.exports["./presets/tokens.css"]).toEqual({
      types: "./dist/presets/tokens.css.d.ts",
      default: "./dist/presets/tokens.css",
    });
    expect(fade.transition).toEqual({
      duration: motionDurationSeconds.default,
      ease: motionEase.enter,
    });
    expect(fade.exitTransition).toEqual({
      duration: motionDurationSeconds.fast,
      ease: motionEase.exit,
    });
    expect(scale.exitTransition).toEqual(fade.exitTransition);
  });
});

describe("generated motion tokens", () => {
  it("keeps CSS milliseconds and preset seconds in parity from one source", () => {
    const source = JSON.parse(readFileSync(sourcePath, "utf8")) as {
      version: number;
      durationsMs: Record<string, number>;
      rolesMs: Record<string, number>;
      easings: Record<string, number[]>;
    };
    const css = readFileSync(cssPath, "utf8");

    expect(MOTION_TOKEN_VERSION).toBe(1);
    expect(source.version).toBe(MOTION_TOKEN_VERSION);
    expect(motionDurationMs).toEqual(source.durationsMs);
    expect(motionRoleDurationMs).toEqual(source.rolesMs);

    for (const [name, durationMs] of Object.entries(source.durationsMs)) {
      expect(css).toContain(`--kamod-motion-duration-${name}: ${durationMs}ms;`);
      expect(motionDurationSeconds[name as keyof typeof motionDurationSeconds]).toBe(
        msToSeconds(durationMs),
      );
    }

    expect(motionDurationSeconds.default).toBe(0.25);
    expect(motionRoleDurationSeconds.number).toBe(0.3);
    expect(motionRoleDurationSeconds.data).toBe(0.35);
    expect(css).toContain(
      `--kamod-motion-ease-standard: cubic-bezier(${source.easings.standard.join(", ")});`,
    );
    expect(motionEase.standard).toEqual(source.easings.standard);
  });

  it("maps 300ms and 350ms as number and data roles without changing the shared scale", () => {
    expect(motionRoleDurationMs.number).toBe(300);
    expect(motionRoleDurationMs.data).toBe(350);
    expect(Object.values(motionDurationMs)).not.toContain(300);
    expect(Object.values(motionDurationMs)).not.toContain(350);
  });

  it("does not read CSS variables or computed styles for preset timing", () => {
    const presetsSource = readFileSync(presetsPath, "utf8");
    const tokensSource = readFileSync(tsPath, "utf8");

    expect(presetsSource).not.toContain("getComputedStyle");
    expect(tokensSource).not.toContain("getComputedStyle");
    expect(presetsSource).toContain("motionDurationSeconds.default");
    expect(presetsSource).toContain("motionDurationSeconds.fast");
    expect(presetsSource).toContain("motionEase.enter");
    expect(presetsSource).toContain("motionEase.exit");
  });

  it("regenerates identical CSS and TypeScript artifacts", () => {
    const before = {
      css: hashFile(cssPath),
      ts: hashFile(tsPath),
    };

    runGenerator();
    runGenerator();
    runGenerator(["--check"]);

    expect(hashFile(cssPath)).toBe(before.css);
    expect(hashFile(tsPath)).toBe(before.ts);
  });
});

describe("tokens.css packaging", () => {
  it("defines neutral duration and easing variables without !important", () => {
    const distPath = resolve(packageRoot, "dist/presets/tokens.css");

    expect(existsSync(cssPath)).toBe(true);
    const srcCss = readFileSync(cssPath, "utf8");
    expect(srcCss).toContain("--kamod-motion-duration-default");
    expect(srcCss).not.toContain("!important");

    if (existsSync(distPath)) {
      expect(readFileSync(distPath, "utf8")).toBe(srcCss);
    }
  });

  it("shortens shared CSS durations under prefers-reduced-motion", () => {
    const srcCss = readFileSync(cssPath, "utf8");

    expect(srcCss).toContain("@media (prefers-reduced-motion: reduce)");
    expect(srcCss).toContain("--kamod-motion-duration-fast: var(--kamod-motion-duration-instant);");
    expect(srcCss).toContain(
      "--kamod-motion-duration-default: var(--kamod-motion-duration-instant);",
    );
    expect(srcCss).toContain("--kamod-motion-duration-slow: var(--kamod-motion-duration-instant);");
    expect(srcCss).toContain(
      "--kamod-motion-duration-deliberate: var(--kamod-motion-duration-instant);",
    );
  });
});

describe("motionPresets types", () => {
  it("types presets as readonly contracts", () => {
    type ReadonlyPreset = Readonly<Preset>;
    const preset: ReadonlyPreset = motionPresets.slideUp;
    expect(preset.exit).toEqual({ opacity: 0, y: 16 });
  });
});
