import { execSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const packageRoot = resolve(fileURLToPath(new URL(".", import.meta.url)), "..");
const motionRoot = resolve(packageRoot, "../..");
const workspaceRoot = resolve(motionRoot, "..");
const uiRoot = join(workspaceRoot, "kamod-ui");
const chartsRoot = join(workspaceRoot, "kamod-charts");
const runtimeRoot = join(workspaceRoot, "kamod-runtime");

const packDir = mkdtempSync(join(tmpdir(), "kamod-motion-packed-compat-"));
const consumerRoot = mkdtempSync(join(tmpdir(), "kamod-motion-packed-consumers-"));

function run(command, options = {}) {
  execSync(command, { stdio: "inherit", ...options });
}

function runCapture(command, options = {}) {
  return execSync(command, { encoding: "utf8", ...options }).trim();
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function findTarball(prefix) {
  const match = readdirSync(packDir).find(
    (name) => name.startsWith(prefix) && name.endsWith(".tgz"),
  );
  if (!match) {
    throw new Error(`Missing tarball ${prefix}*.tgz in ${packDir}`);
  }
  return join(packDir, match);
}

function packPackage(cwd) {
  run(`pnpm pack --pack-destination ${JSON.stringify(packDir)}`, { cwd });
}

function writeConsumer(dir, files) {
  mkdirSync(dir, { recursive: true });
  for (const [name, contents] of Object.entries(files)) {
    writeFileSync(join(dir, name), contents);
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function installedPackage(consumerDir, name) {
  const manifestPath = join(consumerDir, "node_modules", name, "package.json");
  assert(existsSync(manifestPath), `${name} is not installed in ${consumerDir}`);
  const resolved = realpathSync(join(consumerDir, "node_modules", name));
  assert(
    resolved.startsWith(realpathSync(consumerDir)),
    `${name} resolved outside the consumer: ${resolved}`,
  );
  return { manifest: readJson(manifestPath), resolved };
}

function collectMetaInputs(metafile) {
  return Object.keys(metafile.inputs);
}

function mentionsPackage(inputs, name) {
  const encoded = name.replace("/", "+");
  return inputs.some((id) => id.includes(name) || id.includes(encoded));
}

function mentionsBareMotion(inputs) {
  return inputs.some(
    (id) =>
      /(^|\/)node_modules\/motion(\/|$)/.test(id) ||
      id.includes("/motion@") ||
      id.includes("+motion@"),
  );
}

console.log("=== Packed compatibility QA ===\n");
console.log(`Pack directory: ${packDir}`);
console.log(`Consumer root: ${consumerRoot}\n`);

assert(existsSync(join(uiRoot, "packages/motion/package.json")), "kamod-ui is missing");
assert(existsSync(join(chartsRoot, "packages/core/package.json")), "kamod-charts is missing");

const matrix = {
  motion: {
    git: readJson(join(packageRoot, "package.json")),
  },
  ui: {
    git: readJson(join(uiRoot, "packages/core/package.json")),
  },
  uiMotion: {
    git: readJson(join(uiRoot, "packages/motion/package.json")),
  },
  charts: {
    git: readJson(join(chartsRoot, "packages/core/package.json")),
  },
};

console.log("Building local packages…\n");
run("pnpm build", { cwd: packageRoot });
run("pnpm --filter @kamod-ch/themes build", { cwd: uiRoot });
run("pnpm --filter @kamod-ch/ui build", { cwd: uiRoot });
run("pnpm --filter @kamod-ch/ui-motion build", { cwd: uiRoot });
run("pnpm --filter @kamod-ch/charts build", { cwd: chartsRoot });

packPackage(packageRoot);
packPackage(join(uiRoot, "packages/core"));
packPackage(join(uiRoot, "packages/motion"));
packPackage(join(uiRoot, "packages/themes"));
packPackage(join(chartsRoot, "packages/core"));

const tarballs = {
  motion: findTarball("kamod-ch-motion-"),
  ui: findTarball("kamod-ch-ui-2"),
  uiMotion: findTarball("kamod-ch-ui-motion-"),
  themes: findTarball("kamod-ch-themes-"),
  charts: findTarball("kamod-ch-charts-"),
};

for (const [key, tarball] of Object.entries(tarballs)) {
  const packed = JSON.parse(runCapture(`tar -xOf ${JSON.stringify(tarball)} package/package.json`));
  matrix[key] = { ...matrix[key], packed };
  console.log(
    `${packed.name}@${packed.version} packed peers=${JSON.stringify(packed.peerDependencies ?? {})}`,
  );
}

if (existsSync(join(runtimeRoot, "package.json"))) {
  matrix.runtime = {
    git: readJson(join(runtimeRoot, "package.json")),
    adapters: readJson(join(runtimeRoot, "packages/adapters/package.json")),
  };
}

writeFileSync(join(consumerRoot, "matrix.json"), `${JSON.stringify(matrix, null, 2)}\n`);

const staticDir = join(consumerRoot, "static");
writeConsumer(staticDir, {
  "package.json": `${JSON.stringify(
    {
      name: "kamod-packed-static-consumer",
      private: true,
      type: "module",
      dependencies: {
        "@kamod-ch/charts": `file:${tarballs.charts}`,
        "@kamod-ch/ui": `file:${tarballs.ui}`,
        preact: "11.3.0",
        "preact-render-to-string": "6.8.3",
      },
      devDependencies: {
        esbuild: "0.28.2",
      },
    },
    null,
    2,
  )}\n`,
  ".npmrc": "strict-peer-dependencies=true\nauto-install-peers=false\n",
  "app.mjs": `import { h } from "preact";
import { render } from "preact-render-to-string";
import { LineChart } from "@kamod-ch/charts/line";
import { parseDashboardSpec } from "@kamod-ch/charts/dashboard";
import { parseChartSpec } from "@kamod-ch/charts/spec";
import { Button } from "@kamod-ch/ui/button";

const chart = {
  version: 1,
  type: "line",
  dataset: "demo",
  title: "Static chart",
  x: { field: "month", scale: "point" },
  series: [{ id: "revenue", label: "Revenue", field: "revenue" }],
};

const dashboard = {
  version: 1,
  title: "Static dashboard",
  panels: [{ id: "trend", chart }],
};

if (!parseChartSpec(chart).ok) {
  throw new Error("static chart spec rejected");
}
if (!parseDashboardSpec(dashboard).ok) {
  throw new Error("static dashboard spec rejected");
}

const html = render(
  h("div", null,
    h(Button, null, "Static"),
    h(LineChart, {
      data: [
        { month: "Jan", revenue: 12 },
        { month: "Feb", revenue: 18 },
      ],
      xKey: "month",
      xScale: "point",
      series: [{ key: "revenue", label: "Revenue" }],
      initialWidth: 320,
      height: 180,
      title: "Static revenue",
    }),
  ),
);

if (!html.includes("Static") || !html.includes("<svg")) {
  throw new Error("static SSR markup incomplete");
}

console.log("static consumer runtime ok");
`,
});

console.log("\nInstalling static consumer without optional Motion peers…\n");
run("pnpm install --ignore-scripts --strict-peer-dependencies --config.auto-install-peers=false", {
  cwd: staticDir,
});

assert(
  !existsSync(join(staticDir, "node_modules/@kamod-ch/motion")),
  "static consumer installed @kamod-ch/motion",
);
assert(!existsSync(join(staticDir, "node_modules/motion")), "static consumer installed motion");
assert(
  !existsSync(join(staticDir, "node_modules/@kamod-ch/ui-motion")),
  "static consumer installed ui-motion",
);

const staticCharts = installedPackage(staticDir, "@kamod-ch/charts");
assert(
  staticCharts.manifest.version === matrix.charts.packed.version,
  "static charts version mismatch",
);
run("node app.mjs", { cwd: staticDir });
run(
  "./node_modules/.bin/esbuild app.mjs --bundle --outfile=dist/app.js --metafile=dist/meta.json --format=esm --platform=node",
  { cwd: staticDir },
);
const staticInputs = collectMetaInputs(readJson(join(staticDir, "dist/meta.json")));
assert(
  !mentionsPackage(staticInputs, "@kamod-ch/motion") && !mentionsBareMotion(staticInputs),
  `static import graph unexpectedly includes motion:\\n${staticInputs.filter((id) => id.includes("motion")).join("\\n")}`,
);
assert(
  !mentionsPackage(staticInputs, "@kamod-ch/ui-motion"),
  "static import graph includes optional UI Motion",
);
console.log("static import graph excludes Motion peers");

const animatedDir = join(consumerRoot, "animated");
writeConsumer(animatedDir, {
  "package.json": `${JSON.stringify(
    {
      name: "kamod-packed-animated-consumer",
      private: true,
      type: "module",
      dependencies: {
        "@kamod-ch/charts": `file:${tarballs.charts}`,
        "@kamod-ch/motion": `file:${tarballs.motion}`,
        "@kamod-ch/themes": `file:${tarballs.themes}`,
        "@kamod-ch/ui": `file:${tarballs.ui}`,
        "@kamod-ch/ui-motion": `file:${tarballs.uiMotion}`,
        "@preact/signals": "2.12.0",
        motion: "14.14.0",
        preact: "11.3.0",
        "preact-render-to-string": "6.8.3",
      },
      devDependencies: {
        esbuild: "0.28.2",
      },
    },
    null,
    2,
  )}\n`,
  ".npmrc": "strict-peer-dependencies=true\nauto-install-peers=false\n",
  "app.mjs": `import { h } from "preact";
import { render } from "preact-render-to-string";
import { Dialog, DialogTitle, DialogTrigger } from "@kamod-ch/ui/dialog";
import {
  MotionDialogContent,
  MotionDialogOverlay,
  MotionDialogPortal,
} from "@kamod-ch/ui-motion/dialog";
import { LineChart } from "@kamod-ch/charts/motion";
import { parseDashboardSpec } from "@kamod-ch/charts/dashboard";
import { parseChartSpec } from "@kamod-ch/charts/spec";
import { animateNumber } from "@kamod-ch/motion/value";

const chart = {
  version: 1,
  type: "line",
  dataset: "demo",
  title: "Animated chart",
  x: { field: "month", scale: "point" },
  series: [{ id: "revenue", label: "Revenue", field: "revenue" }],
};

const dashboard = {
  version: 1,
  title: "Animated dashboard",
  panels: [{ id: "trend", chart }],
};

if (!parseChartSpec(chart).ok) {
  throw new Error("animated chart spec rejected");
}
if (!parseDashboardSpec(dashboard).ok) {
  throw new Error("animated dashboard spec rejected");
}

const updates = [];
animateNumber({
  from: 0,
  to: 42,
  reducedMotion: true,
  onUpdate: (value) => updates.push(value),
});
if (updates.at(-1) !== 42) {
  throw new Error("animateNumber did not resolve the reduced-motion target");
}

const html = render(
  h("div", null,
    h(Dialog, { defaultOpen: true },
      h(DialogTrigger, null, "Open"),
      h(MotionDialogPortal, null,
        h(MotionDialogOverlay, null),
        h(MotionDialogContent, null, h(DialogTitle, null, "Animated dialog")),
      ),
    ),
    h(LineChart, {
      data: [
        { month: "Jan", revenue: 12 },
        { month: "Feb", revenue: 18 },
      ],
      xKey: "month",
      xScale: "point",
      series: [{ key: "revenue", label: "Revenue" }],
      initialWidth: 320,
      height: 180,
      title: "Animated revenue",
    }),
  ),
);

if (!html.includes("Animated dialog") || !html.includes("<svg")) {
  throw new Error("animated SSR markup incomplete");
}

console.log("animated consumer runtime ok");
`,
});

console.log("\nInstalling animated consumer with strict peers…\n");
run("pnpm install --ignore-scripts --strict-peer-dependencies --config.auto-install-peers=false", {
  cwd: animatedDir,
});

const animatedMotion = installedPackage(animatedDir, "@kamod-ch/motion");
const animatedUiMotion = installedPackage(animatedDir, "@kamod-ch/ui-motion");
assert(
  animatedMotion.manifest.version === "0.2.0",
  "animated consumer did not install motion 0.2.0",
);
assert(
  animatedUiMotion.manifest.peerDependencies["@kamod-ch/motion"] === "^0.2.0",
  "packed ui-motion peer is not ^0.2.0",
);
run("node app.mjs", { cwd: animatedDir });
run(
  "./node_modules/.bin/esbuild app.mjs --bundle --outfile=dist/app.js --metafile=dist/meta.json --format=esm --platform=node --external:preact --external:preact/hooks --external:preact/jsx-runtime",
  { cwd: animatedDir },
);
const animatedInputs = collectMetaInputs(readJson(join(animatedDir, "dist/meta.json")));
assert(
  mentionsPackage(animatedInputs, "@kamod-ch/ui-motion"),
  "animated import graph is missing UI Motion",
);
assert(
  mentionsPackage(animatedInputs, "@kamod-ch/motion"),
  "animated import graph is missing @kamod-ch/motion",
);
assert(
  mentionsPackage(animatedInputs, "@kamod-ch/charts"),
  "animated import graph is missing charts",
);
console.log("animated import graph includes UI Motion, Charts Motion, and @kamod-ch/motion");

function tryInstall(dir) {
  try {
    run(
      "pnpm install --ignore-scripts --strict-peer-dependencies --config.auto-install-peers=false",
      {
        cwd: dir,
      },
    );
    return "passed";
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

const runtimeChartsDir = join(consumerRoot, "runtime-charts");
writeConsumer(runtimeChartsDir, {
  "package.json": `${JSON.stringify(
    {
      name: "kamod-packed-runtime-charts-consumer",
      private: true,
      type: "module",
      dependencies: {
        "@kamod-ch/charts": `file:${tarballs.charts}`,
        "@kamod-ch/motion": `file:${tarballs.motion}`,
        motion: "14.14.0",
        preact: "11.2.0",
        "preact-render-to-string": "6.8.3",
      },
    },
    null,
    2,
  )}\n`,
  ".npmrc": "strict-peer-dependencies=true\nauto-install-peers=false\n",
  "app.mjs": `import { h } from "preact";
import { render } from "preact-render-to-string";
import { LineChart } from "@kamod-ch/charts/motion";
import { parseDashboardSpec } from "@kamod-ch/charts/dashboard";
import { parseChartSpec } from "@kamod-ch/charts/spec";
import { animateNumber } from "@kamod-ch/motion/value";

const chart = {
  version: 1,
  type: "line",
  dataset: "demo",
  title: "Runtime chart",
  x: { field: "month", scale: "point" },
  series: [{ id: "revenue", label: "Revenue", field: "revenue" }],
};
if (!parseChartSpec(chart).ok) throw new Error("runtime chart spec rejected");
if (!parseDashboardSpec({ version: 1, title: "Runtime dashboard", panels: [{ id: "trend", chart }] }).ok) {
  throw new Error("runtime dashboard spec rejected");
}

const updates = [];
animateNumber({ from: 0, to: 7, reducedMotion: true, onUpdate: (value) => updates.push(value) });
if (updates.at(-1) !== 7) throw new Error("runtime animateNumber failed");

const html = render(
  h(LineChart, {
    data: [{ month: "Jan", revenue: 12 }],
    xKey: "month",
    xScale: "point",
    series: [{ key: "revenue", label: "Revenue" }],
    initialWidth: 320,
    height: 180,
    title: "Runtime revenue",
  }),
);
if (!html.includes("<svg")) {
  throw new Error("runtime SSR markup incomplete");
}
console.log("runtime-charts consumer runtime ok");
`,
});

const runtimeUiDir = join(consumerRoot, "runtime-ui");
writeConsumer(runtimeUiDir, {
  "package.json": `${JSON.stringify(
    {
      name: "kamod-packed-runtime-ui-consumer",
      private: true,
      type: "module",
      dependencies: {
        "@kamod-ch/themes": `file:${tarballs.themes}`,
        "@kamod-ch/ui": `file:${tarballs.ui}`,
        "@preact/signals": "2.11.4",
        preact: "11.2.0",
        "preact-render-to-string": "6.8.3",
      },
    },
    null,
    2,
  )}\n`,
  ".npmrc": "strict-peer-dependencies=true\nauto-install-peers=false\n",
  "app.mjs": `import { h } from "preact";
import { render } from "preact-render-to-string";
import { Button } from "@kamod-ch/ui/button";

const html = render(h(Button, null, "Runtime UI"));
if (!html.includes("Runtime UI")) {
  throw new Error("runtime UI SSR markup incomplete");
}
console.log("runtime-ui consumer runtime ok");
`,
});

console.log("\nInstalling runtime charts consumer with Runtime Preact pin…\n");
const runtimeChartsInstall = tryInstall(runtimeChartsDir);
if (runtimeChartsInstall !== "passed") {
  throw new Error(`runtime charts consumer failed strict peers:\\n${runtimeChartsInstall}`);
}
run("node app.mjs", { cwd: runtimeChartsDir });

console.log("\nInstalling runtime UI consumer with Runtime Preact/Signals pins…\n");
const runtimeUiInstall = tryInstall(runtimeUiDir);
const runtimeReport = {
  pins: { preact: "11.2.0", signals: "2.11.4" },
  chartsMotion: { install: runtimeChartsInstall, runtime: "passed" },
  ui: {
    install: runtimeUiInstall,
    runtime: "not run",
  },
};
if (runtimeUiInstall === "passed") {
  run("node app.mjs", { cwd: runtimeUiDir });
  runtimeReport.ui.runtime = "passed";
} else {
  console.log("runtime-ui consumer failed strict peer install against packed local UI/themes");
}
writeFileSync(
  join(consumerRoot, "runtime-report.json"),
  `${JSON.stringify(runtimeReport, null, 2)}\n`,
);

console.log("\nPacked compatibility QA passed.");
console.log(`Matrix: ${join(consumerRoot, "matrix.json")}`);
console.log(`Runtime report: ${join(consumerRoot, "runtime-report.json")}`);
console.log(`Runtime UI install: ${runtimeUiInstall === "passed" ? "passed" : "failed"}`);
