import { Motion } from "@kamod-ch/motion/motion";
import { PresenceList, type PresenceMode } from "@kamod-ch/motion/presence";
import { slideUp } from "@kamod-ch/motion/presets";
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";

const CATALOG = [
  { id: "tokens", label: "Design tokens" },
  { id: "presets", label: "Motion presets" },
  { id: "presence", label: "Presence API" },
  { id: "reduced", label: "Reduced motion" },
] as const;

const MODES: PresenceMode[] = ["sync", "wait"];
const INTERVAL = 0.04;

type CatalogRow = (typeof CATALOG)[number];

type Row = CatalogRow & {
  enterDelay: number;
  exitDelay: number;
};

function createRows(entries: readonly CatalogRow[]): Row[] {
  return entries.map((entry, index) => ({
    ...entry,
    enterDelay: index * INTERVAL,
    exitDelay: (entries.length - 1 - index) * INTERVAL,
  }));
}

export function PresenceListDemo(): JSX.Element {
  const [mode, setMode] = useState<PresenceMode>("sync");
  const [rows, setRows] = useState<Row[]>(() => createRows(CATALOG));
  const [listSettledEmpty, setListSettledEmpty] = useState(false);
  const rowsRef = useRef(rows);
  const nextEntry = CATALOG.find((entry) => !rows.some((row) => row.id === entry.id));
  rowsRef.current = rows;

  return (
    <div class="flex w-full max-w-md flex-col items-stretch gap-4">
      <div class="flex flex-wrap justify-center gap-2" role="group" aria-label="PresenceList mode">
        {MODES.map((entry) => (
          <button
            key={entry}
            type="button"
            class="docs-btn"
            aria-pressed={mode === entry}
            onClick={() => setMode(entry)}
          >
            {entry}
          </button>
        ))}
      </div>
      <div class="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          class="docs-btn"
          disabled={!nextEntry}
          onClick={() => {
            if (!nextEntry) {
              return;
            }
            setListSettledEmpty(false);
            setRows((current) => [...current, { ...nextEntry, enterDelay: 0, exitDelay: 0 }]);
          }}
        >
          Add row
        </button>
        <button
          type="button"
          class="docs-btn"
          disabled={rows.length === 0}
          onClick={() => setRows((current) => current.slice(0, -1))}
        >
          Remove last
        </button>
      </div>
      {listSettledEmpty ? (
        <p class="m-0 text-center text-sm text-muted-foreground">No rows in the list.</p>
      ) : null}
      <ul
        class="m-0 flex list-none flex-col gap-2 p-0"
        data-testid="presence-list"
        hidden={listSettledEmpty}
      >
        <PresenceList
          mode={mode}
          onExitComplete={() => {
            if (rowsRef.current.length === 0) {
              setListSettledEmpty(true);
            }
          }}
        >
          {rows.map((row) => (
            <Motion
              as="li"
              key={row.id}
              class="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground"
              preset={slideUp}
              transition={{ ...slideUp.transition, delay: row.enterDelay }}
              exitTransition={{ ...slideUp.exitTransition, delay: row.exitDelay }}
            >
              <span>{row.label}</span>
              <button
                type="button"
                class="docs-btn min-h-9 px-3"
                onClick={() => setRows((current) => current.filter((entry) => entry.id !== row.id))}
              >
                Remove
              </button>
            </Motion>
          ))}
        </PresenceList>
      </ul>
    </div>
  );
}

export const presenceListDemoCode = `import { Motion } from "@kamod-ch/motion/motion";
import { PresenceList } from "@kamod-ch/motion/presence";
import { slideUp, stagger } from "@kamod-ch/motion/presets";

const delay = stagger(0.04);

<PresenceList mode={mode}>
  {rows.map((row, index) => (
    <Motion
      key={row.id}
      preset={slideUp}
      transition={{ ...slideUp.transition, delay: delay(index) }}
      exitTransition={{
        ...slideUp.exitTransition,
        delay: delay(rows.length - 1 - index),
      }}
    >
      {row.label}
    </Motion>
  ))}
</PresenceList>`;
