---
name: Team Scrambler
description: Good people, well mixed.
colors:
  yolk: "#ffc531"
  egg: "#fbf3df"
  toast: "#e8a33d"
  crust: "#8a6a45"
  cocoa: "#211a12"
  ketchup: "#c8402f"
  chive: "#3f7d3a"
  kitchen-surface: "#fffdf7"
  kitchen-soft: "#f4e9d2"
  kitchen-muted: "#6e5c46"
  kitchen-line: "#cdb68c"
typography:
  display:
    fontFamily: "\"Lilita One\", system-ui, sans-serif"
    fontWeight: 400
    letterSpacing: "-0.01em"
  body:
    fontFamily: "\"Atkinson Hyperlegible\", system-ui, sans-serif"
  data:
    fontFamily: "\"Space Mono\", ui-monospace, SFMono-Regular, monospace"
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  pill: "999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "28px"
components:
  button-stir:
    backgroundColor: "{colors.yolk}"
    textColor: "{colors.cocoa}"
    borderColor: "{colors.cocoa}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
    height: "54px"
  button-stir-hover:
    backgroundColor: "#ffd75e"
  chip-recipe:
    backgroundColor: "{colors.kitchen-surface}"
    textColor: "{colors.cocoa}"
    rounded: "{rounded.pill}"
    padding: "7px 14px"
  chip-recipe-selected:
    backgroundColor: "{colors.yolk}"
    textColor: "{colors.cocoa}"
  card-result:
    backgroundColor: "{colors.kitchen-surface}"
    rounded: "14px"
    padding: "16px"
  input-field:
    rounded: "{rounded.sm}"
  marker-swipe:
    backgroundColor: "{colors.yolk}"
    note: "Flips to {colors.egg} at 70% opacity on the yolk header"
  result-ticket:
    borderColor: "{colors.kitchen-line}"
    textColor: "{colors.kitchen-muted}"
    dashed: true
  stirring-tokens:
    backgroundColor: "{colors.kitchen-surface}"
    outlineColor: "{colors.kitchen-line}"
    accentColor: "{colors.yolk}"
---

# Design System: Team Scrambler

## Overview
**Creative North Star: "A short-order diner, plated in paper and ink"**

Team Scrambler looks like a short-order diner counter, not a corporate dashboard. The whole visual world comes from one idea: you slide an order ticket in, the cook stirs the pot, and your teams come out plated. A saturated yolk sign band marks the action, crisp paper carries the surfaces, deep ink carries the type, and two condiment accents — ketchup and chive — handle danger and freshness. The mood is simple, warm, and a little playful — never corporate, never sleek-tech.

Every surface is warm paper. There is no pure white, no pure black, no cool gray anywhere in the system; even the borders and muted text are tinted from the same toasted palette. Depth is soft and paper-like: hairline warm borders with one low ambient shadow, so cards feel like they rest on the counter rather than float above it. Two signature paper artifacts carry the identity: a hand-drawn marker swipe behind the key count, and an order-ticket strip that summarizes each result.

Confirmed rejections: corporate dashboard aesthetics, cool grays, gradient text, glassmorphism, and decorative blur — none of these exist in the incumbent system and none should be introduced.

**Key Characteristics:**
- Warm, food-derived palette with zero cool neutrals; ketchup and chive as the only saturated accents besides yolk
- Three type voices: Lilita One for display, Atkinson Hyperlegible for body, Space Mono for data labels only
- Soft-layered elevation: 1px warm border plus one low ambient shadow
- Pills for small controls, 12–16px radii for cards and panels
- One yolk moment per view: the action and the selection wear yellow; one marker swipe per view
- The stir is a 2.4s live miniature (paper tokens with real initials swirl on yolk trails, then settle into the result's labeled clusters); all other motion is brief (160ms ease-out) and everything honors reduced-motion

## Colors
A short-order diner palette: one saturated yolk accent over paper cream, toast, and cocoa neutrals, with ketchup red for destructive notes and chive green for positive ones.

### Primary
- **Yolk** (#ffc531): the action color — header band, Stir & scramble button, selected recipe chip, focus ring in the dark theme. Cocoa text always sits on yolk.

### Secondary
- **Toast** (#e8a33d): warm accent for ingredient dots in the stir animation and hover warmth; never a text color on light surfaces.

### Condiments
- **Ketchup** (#c8402f): destructive and error accents — delete actions, error roles.
- **Chive** (#3f7d3a): positive, calm accents — success roles and quality bars. The CSS keeps a `--sage` alias pointing at chive for older references.

### Neutral
- **Egg** (#fbf3df): page background in the light theme; also the marker-swipe color on the yolk header.
- **Kitchen Surface** (#fffdf7): cards, chips, the table region — the "paper" components rest on.
- **Kitchen Soft** (#f4e9d2): the prep-station panel, icon tiles, zebra rows, the pot contents — one step deeper than surface.
- **Cocoa** (#211a12): primary text on light surfaces; also the text color on yolk, pot outlines, and spoon handle.
- **Crust** (#8a6a45): icons, the light-theme focus ring, warm emphasis, the pot body.
- **Kitchen Muted** (#6e5c46): secondary text and descriptions — a crust tint, never gray.
- **Kitchen Line** (#cdb68c): all hairline borders, including the ticket strip's dashed rules.

Dark theme (`egg-dark`, the "midnight griddle" sibling) remaps the same roles: background #221a13, surface #2e2318, soft #3a2d1e, ink #fff3d6, muted #d3bd9e, line #5f4c33, focus yolk; shadows deepen to rgb(0 0 0 / 0.25). The header band stays yolk in both themes. Status colors come from the daisyUI semantic roles (info, success, warning, error) and appear only in banners, form states, and quality scoring.

### Named Rules
**The Yolk Rule.** Yolk is reserved for action and selection — the header band, the stir button, the selected chip, the dark-theme focus ring. If everything is yolk, nothing is; one yolk moment per view.

**The Marker Rule.** One hand-drawn marker swipe per view, behind the single key number (the header count). On paper surfaces the swipe is yolk; on the yolk header it flips to egg cream so it stays visible. Never stack swipes or use them decoratively.

**The Warm Neutral Rule.** Every neutral carries warmth from the same toasted hue family. Pure gray, pure black, and pure white are never used, and muted text is tinted from crust rather than desaturated.

## Typography
**Display / Body / Data Fonts:** Lilita One (self-hosted, OFL license, `public/fonts/LilitaOne-Regular.ttf`) for display; Atkinson Hyperlegible (self-hosted woff2, OFL) for body — a legibility-driven replacement for Inter, with distinguishing letterforms that stay clear at small sizes; Space Mono (self-hosted woff2, OFL) for data labels only. Lilita One is a chunky, rounded display face with a single 400 weight — it smiles; Atkinson carries all reading; Space Mono gives counts and scores their order-ticket voice.

### Hierarchy
- **Display** (Lilita One 400, clamp(1.7rem, 3vw, 2.35rem), tracking -0.02em, line-height 1): the header brand only.
- **Headline** (Lilita One 400, clamp(1.55rem, 2.4vw, 2rem), tracking -0.01em): section headings such as "Your group" and "Recipe & settings".
- **Title** (Lilita One 400, 1.45rem): panel headings and the empty-state heading (1.4rem).
- **Body** (Atkinson Hyperlegible, 1rem base; 0.86rem descriptions; 0.78rem meta): everything readable; weights 400 and 700. Inputs never go below 1rem.
- **Label** (Atkinson Hyperlegible, 0.72–0.78rem, weight 700, kitchen-muted): field labels and helper text.
- **Data** (Space Mono 400/700, 0.72–0.78rem, tabular numerals): the header count, dataset summary, dock summary, quality scores, team counts, metric badges, and the order-ticket strip. Never for sentences.

### Named Rules
**The Three-Voice Rule.** Lilita One speaks only in the brand and headings; Atkinson carries all body copy, labels, and table cells; Space Mono carries only short numeric data labels. Never set paragraphs in the display face, and never set sentences in the data face.

## Layout
A single centered container (max 1500px) holds a header band, the main workspace, and a quiet footer. The workspace is a two-column grid — prep column `minmax(0, 0.92fr)`, results column `minmax(0, 1.08fr)`, gap `clamp(1.25rem, 3vw, 2.25rem)` — collapsing to one column below 900px, where the stir dock becomes a fixed bottom bar respecting safe-area insets.

Spacing rhythm: main column gap 28px (1.75rem), panel padding 20px (1.25rem), inner section gap 16px (1rem), tight control groups 8px (0.5rem). Breakpoints observed: 1200px, 900px (layout collapse), 700px (header summary hides), 640px, 480px. The people table lives in its own scroll region (max height 420px) so long lists never stretch the page. Density is comfortable: generously separated sections, tight groups within them.

When a stir starts, the app scrolls the results panel into view (smooth, centered; instant under reduced motion) unless it is already fully visible — the animation never plays off-screen.

## Elevation & Depth
Soft-layered (confirmed): components rest on the counter with a hairline warm border plus one low ambient shadow. Hover lifts slightly; nothing bounces.

**Shadow Vocabulary:**
- **Card ambient** — `0 8px 22px rgb(33 26 18 / 0.08)` light, `0 8px 22px rgb(0 0 0 / 0.25)` dark: result cards, quality banner, chip and card surfaces.
- **Stir resting** — `0 6px 16px rgb(45 37 31 / 0.14)`; **stir hover** — `0 8px 20px rgb(45 37 31 / 0.18)`: the primary action only.
- **Brand egg** — `drop-shadow(0 4px 5px rgb(45 37 31 / 0.18))`: the header mascot.
- **Focus ring** — `outline: 3px solid var(--kitchen-focus)` with 3px offset (crust in light, yolk in dark): a ring, not a shadow, on every focus-visible control.

### Named Rules
**The Counter Rule.** Depth comes from one soft ambient shadow over a 1px warm border — paper on a counter, not floating glass. Hover states deepen the same shadow slightly; no component stacks multiple shadows or uses colored halos.

## Shapes
A four-step radius scale keeps the system soft but disciplined: 8px for fields and selector controls (daisyUI `--radius-field` / `--radius-selector`), 12px for buttons, inputs, and small surfaces, 14px for result cards, 16px for large panels (prep station, empty states, mixing bowls), and 999px pills for chips, count badges, and metric badges. Borders are always 1px solid kitchen-line; dashed borders signal optional or empty things (drop zones, empty states, the fixed Name chip, bye notices) and rule the order-ticket strip top and bottom. No masks, clips, or decorative cutouts — the only clipping is the visually-hidden input technique for native radios.

## Components
**Stir button (signature).** The one big yolk moment: full-width, 54px tall, 12px radius, 1px cocoa border, cocoa text on yolk with a cooking-pot icon, resting shadow that deepens on hover, disabled at 58% opacity with no shadow. Label names the action ("Stir & scramble").

**Stirring tokens (live miniature).** While a stir runs, the results panel shows a top-down mixing bowl: each person is a paper token with their two-letter monogram in Space Mono (capped at 20, with a dashed "+N" overflow token). Tokens deal in staggered, swirl on three orbit rings with yolk arc trails, then settle into clusters matching the scenario's group count — labeled dashed rings for teams, tables, and pairs (labels hide for one circle or dense layouts), phyllotaxis packing for large groups. The 2.4s timeline is rAF-driven with deterministic per-token randomness and ends on a ~600ms hold of the settled clusters. Reduced-motion users get the static settled frame and no artificial delay. Copy: "Stirring the pot…" in Lilita One with a quiet subline.

**Marker swipe.** An SVG highlighter streak with a wobbly hand-drawn path behind the header count — the app's one marker moment per view. Yolk at 50% opacity on paper surfaces; egg cream at 70% on the yolk header (38% yolk in the dark theme off-header). Ink text always sits above the stroke.

**Order ticket.** A strip under the results heading with dashed kitchen-line rules top and bottom, set in Space Mono uppercase with wide tracking: "20 people · 0 rules · 4 teams". It summarizes the run like a diner order ticket and appears once a result exists.

**Recipe chips.** Small pills (999px) with a 16px icon and 0.84rem/700 label; surface background with a line border, yolk fill with cocoa border when selected; native radio inputs stay visually hidden but keyboard-operable, with the 3px focus ring on the chip. The selected recipe's description sits below the row in muted text.

**Criteria chips.** Smaller pills listing the group's columns; the fixed Name chip wears a dashed border, removable columns carry an 18–22px × button that tints ketchup-red on hover (32px on coarse pointers).

**Result cards.** The card family — mixing bowls, gift circles, coffee tickets, seating tables, speed rounds — shares one anatomy: kitchen-surface fill, 1px line border, 14px radius, card ambient shadow, 16px padding. Team counts and metric badges are set in Space Mono.

**Inputs and quick-add.** daisyUI bordered inputs at 8px radius, never below 1rem text; the quick-add bar pairs a flexible name input with Add and Paste list buttons, and Enter submits.

**Disclosures.** Full-width trigger rows with a 700-weight label, a count pill (surface fill, line border, tabular numerals), and a chevron that rotates 180° over 180ms ease-out; panels open below a hairline divider.

**People table.** daisyUI zebra table inside a bordered scroll region (12px radius, max 420px tall); sortable headers are buttons with arrow icons and `aria-sort`; row actions are ghost icon buttons (pencil, trash) with ketchup-tinted delete.

**Quality banner.** A result-card variant with an overall score in Space Mono, per-criterion progress bars colored by daisyUI success/warning/error roles, and a muted note when perfect balance is mathematically impossible.

## Do's and Don'ts
### Do:
- **Do** reserve yolk (#ffc531) for the primary action and selected states, with cocoa text on it.
- **Do** keep every neutral warm — egg, surface, soft, cocoa, and crust tints only.
- **Do** set display text in Lilita One, body text in Atkinson Hyperlegible, and short numeric labels in Space Mono, at the observed sizes.
- **Do** use pills (999px) for small controls and 12–16px radii for cards and panels.
- **Do** keep transitions at 160ms ease-out (180ms for the chevron) and only under `prefers-reduced-motion: no-preference`; the stir miniature is the one long, deliberate moment.
- **Do** use the 3px kitchen-focus outline with 3px offset on every focus-visible control.

### Don't:
- **Don't** introduce pure gray, pure black, or pure white — every neutral carries warmth.
- **Don't** set body copy, labels, or table data in Lilita One, or sentences in Space Mono; each voice has exactly one job.
- **Don't** add gradients, gradient text, glassmorphism, or decorative blur — none exist in this system.
- **Don't** stack marker swipes or add a second one to a view; the swipe marks the single key number only.
- **Don't** ship browser-default focus rings, selection colors, or scrollbars; use the kitchen tokens.
- **Don't** animate for users who prefer reduced motion; keep the interface static and remove artificial delays.
- **Don't** stack multiple shadows or use zero-offset colored halos; one ambient shadow per component.
