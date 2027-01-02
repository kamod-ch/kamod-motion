import { Motion } from "@kamod-ch/motion/motion";
import { Presence } from "@kamod-ch/motion/presence";
import { scale } from "@kamod-ch/motion/presets";
import type { JSX } from "preact";
import { useState } from "preact/hooks";

export function FadeScaleDemo(): JSX.Element {
  const [visible, setVisible] = useState(true);

  return (
    <div class="flex flex-col items-center gap-4">
      <button type="button" class="docs-btn" onClick={() => setVisible((value) => !value)}>
        {visible ? "Hide" : "Show"} panel
      </button>
      <Presence show={visible}>
        <Motion
          class="flex h-32 w-48 items-center justify-center rounded-xl border border-brand/30 bg-brand/10 text-sm font-medium text-foreground shadow-sm"
          preset={scale}
        >
          Fade + scale
        </Motion>
      </Presence>
    </div>
  );
}

export const fadeScaleDemoCode = `import { Motion } from "@kamod-ch/motion/motion";
import { Presence } from "@kamod-ch/motion/presence";
import { scale } from "@kamod-ch/motion/presets";

<Presence show={visible}>
  <Motion preset={scale}>Fade + scale</Motion>
</Presence>`;
