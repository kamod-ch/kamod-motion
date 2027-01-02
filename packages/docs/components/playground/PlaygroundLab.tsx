import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { AnimatedNumberDemo, animatedNumberDemoCode } from "../demos/AnimatedNumberDemo";
import { FadeScaleDemo, fadeScaleDemoCode } from "../demos/FadeScaleDemo";
import { PresenceDemo, presenceDemoCode } from "../demos/PresenceDemo";
import { PresenceListDemo, presenceListDemoCode } from "../demos/PresenceListDemo";
import { ReducedMotionDemo, reducedMotionDemoCode } from "../demos/ReducedMotionDemo";
import { StaggerListDemo, staggerListDemoCode } from "../demos/StaggerListDemo";
import { SvgPathDemo, svgPathDemoCode } from "../demos/SvgPathDemo";
import { ExampleFrame } from "../shared/ExampleFrame";

const DEMOS = [
  { id: "fade-scale", label: "Fade + scale", preview: <FadeScaleDemo />, code: fadeScaleDemoCode },
  { id: "presence", label: "Presence", preview: <PresenceDemo />, code: presenceDemoCode },
  {
    id: "presence-list",
    label: "Presence list",
    preview: <PresenceListDemo />,
    code: presenceListDemoCode,
  },
  { id: "stagger", label: "Stagger list", preview: <StaggerListDemo />, code: staggerListDemoCode },
  {
    id: "reduced-motion",
    label: "Reduced motion",
    preview: <ReducedMotionDemo />,
    code: reducedMotionDemoCode,
  },
  {
    id: "animated-number",
    label: "Animated number",
    preview: <AnimatedNumberDemo />,
    code: animatedNumberDemoCode,
  },
  { id: "svg-path", label: "SVG path", preview: <SvgPathDemo />, code: svgPathDemoCode },
] as const;

export function PlaygroundLab(): JSX.Element {
  const [active, setActive] = useState<(typeof DEMOS)[number]["id"]>("fade-scale");
  const demo = DEMOS.find((entry) => entry.id === active) ?? DEMOS[0];

  return (
    <div class="mx-auto max-w-[var(--docs-content-max)] px-4 py-10 sm:px-6 lg:px-8">
      <header class="mb-8 max-w-2xl space-y-3">
        <h1 class="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Playground
        </h1>
        <p class="text-base leading-7 text-muted-foreground">
          Try live demos powered by published @kamod-ch/motion entry points — mini engine by
          default.
        </p>
      </header>

      <div class="mb-6 flex flex-wrap gap-2" role="group" aria-label="Playground demos">
        {DEMOS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            class="docs-btn rounded-full px-3.5"
            aria-pressed={active === entry.id}
            onClick={() => setActive(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <ExampleFrame
        title={demo.label}
        preview={demo.preview}
        code={demo.code}
        badges={["@kamod-ch/motion", "mini engine"]}
      />
    </div>
  );
}
