---
name: Kamod Motion
description: Preact-first animation docs recorded as a quiet lab notebook.
colors:
  primary: "#6366f1"
  primary-hover: "#4f46e5"
  primary-foreground: "#0f1029"
  primary-dark: "#818cf8"
  primary-hover-dark: "#a5b4fc"
  primary-foreground-dark: "#eef2ff"
  brand-orange: "#f8a721"
  background: "#fff"
  foreground: "oklch(14.5% 0 none)"
  muted: "oklch(97% 0 none)"
  muted-foreground: "oklch(43.9% 0 none)"
  border: "oklch(92.2% 0 none)"
  card: "#fff"
  card-foreground: "oklch(14.5% 0 none)"
  background-dark: "oklch(14.5% 0 none)"
  foreground-dark: "oklch(98.5% 0 none)"
  muted-dark: "oklch(26.9% 0 none)"
  muted-foreground-dark: "oklch(70.8% 0 none)"
  border-dark: "color-mix(in oklab, oklch(98.5% 0 none) 10%, transparent)"
  card-dark: "oklch(20.5% 0 none)"
  card-foreground-dark: "oklch(98.5% 0 none)"
typography:
  display:
    fontFamily: "IBM Plex Sans, Segoe UI, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.15rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "IBM Plex Sans, Segoe UI, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.4rem"
    fontWeight: 600
    lineHeight: 1.28
    letterSpacing: "-0.025em"
  title:
    fontFamily: "IBM Plex Sans, Segoe UI, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.08rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.025em"
  body:
    fontFamily: "IBM Plex Sans, Segoe UI, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "IBM Plex Sans, Segoe UI, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.7rem"
    fontWeight: 600
    letterSpacing: "0.08em"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
    fontSize: "0.84em"
    fontWeight: 500
rounded:
  sm: "0.5rem"
  md: "0.625rem"
  lg: "0.75rem"
  xl: "0.8rem"
  card: "0.875rem"
spacing:
  header: "3.5rem"
  sidebar: "16.5rem"
  outline: "14rem"
  measure: "70ch"
  content: "56rem"
  shell: "90rem"
  hit: "2.75rem"
components:
  button-docs:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.sm}"
    padding: "0.4rem 0.9rem"
    height: "2.5rem"
  button-docs-hover:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.sm}"
  button-docs-pressed:
    textColor: "{colors.foreground}"
    rounded: "{rounded.sm}"
  input-search:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.sm}"
    padding: "0 0.75rem 0 2.25rem"
    height: "2.5rem"
  chip-code:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "0.32rem"
    padding: "0.06em 0.36em"
  chip-badge:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.muted-foreground}"
    rounded: "999px"
    padding: "0.125rem 0.5rem"
  card-example:
    backgroundColor: "{colors.card}"
    textColor: "{colors.card-foreground}"
    rounded: "{rounded.card}"
  card-install:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.card}"
    padding: "1rem"
  nav-sidebar-active:
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "0 0.75rem"
    height: "2.75rem"
  table-docs:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.card}"
---

# Design System: Kamod Motion

## Overview

**Creative North Star: "The Motion Lab Notebook"**

Kamod Motion keeps a working notebook for Preact animation. Each docs page is an entry: the import, the engine, the constraint, then a specimen on a dotted stage. The reader comes to install a package, compare mini and hybrid, or try a demo. The page answers in that order, with measured type, hairline rules, and one indigo mark for anything that can be followed or focused.

IBM Plex Sans is the notebook hand. Kamod Indigo underlines links, rings focus, dots lists, and tints the current page. Kamod Orange stays on the word Motion beside the Kamod mark. Demo cards sit in the entry as bordered specimens. Tables hold measurements. Code stays in monospace blocks with a copy control.

**Key Characteristics:**

- Neutral paper and ink, with Kamod Indigo as the only interactive accent
- 70ch reading measure inside a 56rem article column
- IBM Plex Sans for UI and prose; monospace for code, imports, and badges
- Restrained controls: 8px radii, 1px borders, muted hover fills, 44px hit targets on header actions
- Kamod Orange reserved for the logo suffix
- Specimens live in 14px demo cards with a dotted stage

## Colors

Cool-neutral paper and ink carry the notebook. Kamod Indigo is the interactive voice. Kamod Orange is the logo mark.

### Primary

- **Kamod Indigo** (`#6366f1` light / `#818cf8` dark): links, focus rings, caret, list markers, active tabs, heading permalinks on hover, and pressed playground pills. Hover shifts to `#4f46e5` in light mode and `#a5b4fc` in dark mode.
- **Indigo Ink** (`#0f1029` light / `#eef2ff` dark): text on filled indigo surfaces such as the skip link.

### Secondary

- **Kamod Orange** (`#f8a721`): logo suffix only.

### Neutral

- **Paper** (`#fff` light / `oklch(14.5% 0 none)` dark): page and header ground.
- **Ink** (`oklch(14.5% 0 none)` light / `oklch(98.5% 0 none)` dark): primary text.
- **Muted Wash** (`oklch(97% 0 none)` light / `oklch(26.9% 0 none)` dark): sidebar, hover fills, code chips, table heads, install bars.
- **Muted Ink** (`oklch(43.9% 0 none)` light / `oklch(70.8% 0 none)` dark): descriptions, idle nav, captions, footer.
- **Hairline** (`oklch(92.2% 0 none)` light / `color-mix(in oklab, oklch(98.5% 0 none) 10%, transparent)` dark): borders and dividers.
- **Card** (`#fff` light / `oklch(20.5% 0 none)` dark): demo frames, code previews, tables.

### Named Rules

**The One Accent Rule.** Kamod Indigo is the interactive voice. Kamod Orange stays on the logo suffix.

**The Neutral Ground Rule.** Page, card, and muted surfaces stay chroma-free. Color enters through indigo actions and the orange mark.

**The Selection Rule.** Text selection uses a 32% indigo wash. The caret is Kamod Indigo.

## Typography

**Display Font:** IBM Plex Sans (with Segoe UI, ui-sans-serif, system-ui, sans-serif)
**Body Font:** IBM Plex Sans (with Segoe UI, ui-sans-serif, system-ui, sans-serif)
**Label/Mono Font:** ui-monospace, SFMono-Regular, Menlo, Consolas, monospace
**Logo Suffix Font:** Quicksand 700, used only on the Kamod product suffix

**Character:** IBM Plex Sans writes the notebook: even, technical, readable at docs sizes. Quicksand appears only as the orange product suffix.

### Hierarchy

- **Display** (600, 2.15rem from `sm`, 1.2, -0.025em): docs page titles. Playground uses 1.875rem, then 2.25rem from `sm`.
- **Headline** (600, 1.4rem, 1.28, -0.025em): article `h2`, with a quiet permalink.
- **Title** (600, 1.08rem, 1.35, -0.025em): article `h3`. Demo titles sit at 1rem.
- **Body** (400, 1.0625rem, 1.75): article prose, capped at 70ch. The first paragraph sits at 1.125rem in full ink. Page descriptions sit at 1rem / 1.75 in muted ink.
- **Label** (600, 0.7rem, 0.08em, uppercase): sidebar groups and the outline heading. Version and language badges use 0.7rem without uppercase.

### Named Rules

**The Measure Rule.** Running prose stays within 70ch. Tables, demos, install bars, and code may use the full content column.

**The Mono Reserve Rule.** Monospace is for code, import paths, install commands, and engine badges.

## Layout

The shell maxes at 90rem. From `lg`, the docs grid is a 16.5rem sidebar plus a flexible article; from `xl`, a 14rem outline joins on the right. The header is a sticky 3.5rem bar. Article padding is 1rem, then 1.5rem, then 2.5rem. Content caps at 56rem.

Reading rhythm: 2.85rem above `h2`, 1.9rem above `h3`, 0.95rem around paragraphs and lists. The first `h2` on a page that starts with a heading has no extra top margin. Playground routes drop the sidebar and outline, keep the header, and center a 56rem lab. A hairline footer closes every page with muted 0.875rem text.

Breakpoints: 640px, 768px, 1024px, 1280px. Below 640px the logo suffix hides. Below 768px search moves into the header menu. Below 1024px the sidebar becomes that menu. Below 1280px the outline hides. The version pill appears from 1280px.

## Elevation & Depth

The notebook is flat with tonal layers. Hairlines, muted sidebar wash, and card fills carry structure. Demo cards use a 1px, 6% ink shadow as a rest hint. The header uses paper at 95% opacity and backdrop blur so the article can pass underneath.

### Shadow Vocabulary

- **Card rest** (`0 1px 2px color-mix(in oklab, var(--foreground) 6%, transparent)`): example frames only.

### Named Rules

**The Quiet Lift Rule.** Shadows appear on demo cards as a rest hint. Hover changes fill or border, and elevation stays put.

## Shapes

Corners stay modest. Theme radius is 0.625rem. Docs buttons and search fields use 0.5rem. Sidebar items use 0.75rem. Inline code blocks in prose use 0.8rem. Demo cards, tables, install bars, and code previews use 0.875rem (`rounded-xl` on the 0.625rem theme radius). Inline code chips use 0.32rem. Heading permalinks use 0.35rem. Version and engine badges are pills. Borders are 1px hairlines. Demo stages use an 18px dotted grid on a muted wash. Playground pills render at 0.5rem because the docs button radius wins over a pill class.

## Components

Controls stay restrained and clear: 8px radii, 1px borders, muted hover fills.

### Buttons

- **Shape:** gently rounded (0.5rem), minimum height 2.5rem; header and copy actions grow to a 2.75rem hit target
- **Default:** paper fill, ink text, hairline border, 0.4rem 0.9rem padding
- **Hover:** muted fill
- **Pressed:** 14% indigo fill and indigo-mixed border; playground demo switches use this state
- **Focus:** 2px indigo ring with 2px offset
- **Theme toggle:** same docs button, labeled System, Light, or Dark
- **Copy:** docs button with a 14px icon; the icon crossfades to a check and the label swaps to Copied for 1.5s

### Chips

- **Inline code:** muted wash, 1px hairline, 0.32rem radius, monospace 0.84em
- **Strong code:** indigo-tinted border and wash
- **Language / engine badge:** muted fill, 0.7rem monospace, muted ink; language chips use 0.375rem radius, engine badges are pills
- **Version pill:** hairline, muted wash at 50%, 0.7rem medium, visible from `xl`

### Cards / Containers

- **Corner Style:** 0.875rem on example frames, tables, install bars, and code previews
- **Background:** card fill; install bars use muted wash at 40%
- **Shadow Strategy:** quiet card rest shadow on example frames
- **Border:** 1px hairline
- **Internal Padding:** 1rem to 1.25rem on demo headers; 1.25rem to 1.5rem on demo stages; 1rem on install bars

### Inputs / Fields

- **Style:** 2.5rem search field, 0.5rem radius, hairline border, paper fill, 0.875rem text, 16px search icon inset
- **Focus:** indigo ring
- **Placeholder:** muted ink, "Search docs..."
- **Empty:** muted 0.875rem sentence naming the query and a shorter example such as Motion or SVG

### Navigation

- **Header:** sticky paper bar, 3.5rem, hairline bottom. Primary links are 0.875rem medium with a 2.75rem hit height; the current page uses a muted pill.
- **Sidebar:** muted wash at 25%, uppercase group labels, 2.75rem rows. The current page uses a 10% indigo wash and medium ink.
- **Outline:** 0.875rem links; the current heading uses a muted fill. Nested headings indent further.
- **Permalinks:** 1.35rem icon beside `h2`/`h3`, muted at 42% opacity; hover and focus turn indigo with a 10% wash.
- **Mobile:** header menu below 1024px; search moves into that menu below 768px.
- **Skip link:** indigo fill, indigo ink, appears on focus.

### Tables

- **Frame:** 0.875rem radius, hairline border, horizontal scroll, minimum table width 32rem
- **Head:** muted wash at 80%, 0.875rem, weight 600, ink, nowrap
- **Cells:** 0.65rem 0.8rem padding, hairline bottom, body ink mixed 86% with muted ink
- **Code in cells:** muted chip, 0.35rem radius

### Code Preview

- **Frame:** 0.875rem radius, hairline, card fill
- **Toolbar:** hairline bottom, optional 0.875rem title, language chip, copy button
- **Body:** 0.8125rem monospace, 1.625 line-height, 1rem padding
- **Embedded:** sits inside an example frame with no outer radius or border

### Example Frame

The signature specimen card: optional title, description, and mono badges; Preview/Code tabs with an indigo underline on the active tab; dotted demo stage; code preview on the Code tab.

### Lists

- **Unordered:** indigo 0.38rem dots, 1.35rem indent
- **Ordered:** indigo tabular numerals
- **Next-step rows:** links in padded 0.65rem rows with 0.65rem radius and a muted hover wash

## Do's and Don'ts

### Do:

- **Do** keep article prose within 70ch and IBM Plex Sans.
- **Do** use Kamod Indigo for links, focus, caret, current-page state, list markers, and pressed demo pills.
- **Do** keep Kamod Orange on the logo suffix.
- **Do** put live specimens in a 14px demo card with a hairline border and the dotted stage.
- **Do** keep header actions on a 44px hit target.
- **Do** honor reduced motion: durations collapse to 0ms and spatial animation yields.

### Don't:

- **Don't** use Kamod Orange as a button, link, or body color.
- **Don't** introduce a second interactive accent beside Kamod Indigo.
- **Don't** set running prose in monospace or display sizes.
- **Don't** lift cards with large drop shadows.
- **Don't** document React or `motion/react` surfaces in this visual system.
- **Don't** hide heading permalinks from keyboard focus; they stay in the tab order at rest opacity.
