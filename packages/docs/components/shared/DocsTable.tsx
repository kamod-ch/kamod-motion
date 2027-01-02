import type { ComponentChildren, JSX } from "preact";

export function DocsTable({ children }: { children: ComponentChildren }): JSX.Element {
  return (
    <div class="docs-table my-5 overflow-x-auto rounded-xl border border-border">
      <table class="w-full min-w-[32rem] border-collapse text-left text-sm">{children}</table>
    </div>
  );
}
