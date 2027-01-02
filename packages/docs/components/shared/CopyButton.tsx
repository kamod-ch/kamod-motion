import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { CheckIcon, CopyIcon } from "./Icons";

type CopyButtonProps = {
  value: string;
  class?: string;
  label?: string;
};

export function CopyButton({
  value,
  class: className = "",
  label = "Copy",
}: CopyButtonProps): JSX.Element {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      class={`docs-btn min-h-9 px-3 ${className}`}
      aria-label={copied ? "Copied" : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1500);
        } catch {
          setCopied(false);
        }
      }}
    >
      {copied ? <CheckIcon class="size-3.5" /> : <CopyIcon class="size-3.5" />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}
