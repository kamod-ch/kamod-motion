# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are Preact developers building Kamod applications. They add enter, update, and exit motion to overlays, presence transitions, SVG reveals, and numeric counters, then check the docs, playground, and bundle sizes before shipping.

## Product Purpose

`@kamod-ch/motion` gives Preact apps animation primitives on Vanilla Motion without React bindings. Success means a consumer can install the published package, animate with the default mini engine, opt into hybrid APIs only when needed, and keep motion respectful of `prefers-reduced-motion`.

## Positioning

Kamod Motion is Preact-first. It wraps Vanilla Motion (`motion`) and does not ship, re-export, or document `motion/react`, `react`, or `react-dom`. The default export map uses `motion/mini`; the full hybrid engine is available only through `@kamod-ch/motion/hybrid` and hybrid subpaths.

## Operating Context

Consumers install `@kamod-ch/motion` with peer dependencies `preact` (`^11`) and `motion` (`^14`). They import published entry points, not package source. Duration tokens come from `@kamod-ch/motion/presets/tokens.css` and share a versioned source with the JavaScript presets.

The private docs site in `packages/docs` is the evaluation surface: introduction, installation, component and hook guides, SSR, accessibility, bundle sizes, and a playground. Local docs run with `pnpm docs:dev`. The published docs homepage is `https://kamod-ch.github.io/kamod-motion/`.

The monorepo also contains `packages/core` (the published library) and `examples/preact-vite` (tarball QA consumer).

## Capabilities and Constraints

Published capabilities include `Motion`, `Presence`, `PresenceList`, presets, `useAnimate`, `useReducedMotion`, `animateNumber` / `useAnimateNumber`, and `animateSvg` / `useAnimateSvg` on the mini engine. Hybrid opt-in covers `MotionValue`, springs, stagger, scroll, `inView`, hover, and press.

Binding constraints from the repository architecture:

- ESM-only published package
- Default mini engine; root exports must not import the hybrid engine
- No `motion/react`, `react`, or `react-dom`
- Core package must not depend on `@kamod-ch/ui`, `@kamod-ch/charts`, or `@kamod-ch/themes`
- No layout projection, drag/gesture wrappers, or SVG path `d` morphing in the current line
- SSR must not call `animate` during render; reduced motion defaults to false when `matchMedia` is unavailable
- When reduced motion is active, animations jump to the target state instead of relying on WAAPI

Package version in source is `0.2.0`. License is MIT.

## Brand Commitments

Product name: Kamod Motion. Package name: `@kamod-ch/motion`. Logos live in `.github/assets/logo-kamod-motion-light.svg` and `.github/assets/logo-kamod-motion-dark.svg`. Docs use the Kamod mark from `@kamod-ch/brand`.

Voice in the existing docs is direct and technical: name the import, the engine, and the constraint.

## Evidence on Hand

Real materials: repository README, `.docs/ARCHITECTURE.md`, release notes in `.docs/`, package READMEs, the PreactPress docs, live demos, playground, and measured bundle-size pages. There are no testimonials, customer stories, or third-party benchmarks in this repository. Future work must not invent them.

## Product Principles

1. Preact is the runtime. React Motion APIs stay out of the package and the docs.
2. Mini is the default. Hybrid is an explicit import with a known bundle cost.
3. Published entry points are the contract. Deep imports from package source are unsupported.
4. Motion yields to the user. Reduced motion, focus, and readable docs outrank decorative animation.
5. Core stays independent. UI, charts, and themes may consume motion; motion does not depend on them.

## Accessibility & Inclusion

Honor `prefers-reduced-motion`. Keep focus predictable on animated overlays. Avoid infinite spatial loops without a pause control. Animated numeric content should expose a polite live region. Docs are scanned with `@axe-core/playwright` in CI.
