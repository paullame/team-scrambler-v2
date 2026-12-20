---
name: Team Scrambler
description: Good people, well mixed.
colors:
  yolk: "#f6c945"
  egg: "#fff9e8"
  toast: "#e8a33d"
  crust: "#7a4e2d"
  cocoa: "#2d251f"
  sage: "#6f8060"
  kitchen-surface: "#fffdf7"
  kitchen-soft: "#f3e7c7"
  kitchen-muted: "#6c5b4b"
  kitchen-line: "#d5c39e"
typography:
  display:
    fontFamily: "\"Lilita One\", system-ui, sans-serif"
    fontWeight: 400
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, system-ui, Avenir, Helvetica, Arial, sans-serif"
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
---

# Design System: Team Scrambler

## Overview
**Creative North Star: "A simple, playful scrambled-eggs theme"**

Team Scrambler looks like a friendly kitchen counter, not a corporate dashboard. The whole visual world comes from one idea: cracking eggs and stirring a pot. Yolk yellow marks the action, warm egg tones carry the surfaces, and a chunky display face gives the brand its smile. The mood is simple and playful — never corporate, never sleek-tech.

Every surface is warm. There is no pure white, no pure black, no cool gray anywhere in the system; even the borders and muted text are tinted from the same toasted palette. Depth is soft and paper-like: hairline warm borders with one low ambient shadow, so cards feel like they rest on the counter rather than float above it.

Confirmed rejections: corporate dashboard aesthetics, cool grays, gradient text, glassmorphism, and decorative blur — none of these exist in the incumbent system and none should be introduced.

**Key Characteristics:**
- Warm, food-derived palette with zero cool neutrals
- Two type voices: Lilita One for display, Inter for everything else
- Soft-layered elevation: 1px warm border plus one low ambient shadow
- Pills for small controls, 12–16px radii for cards and panels
- One yolk moment per view: the action and the selection wear yellow
- Motion is brief (160ms ease-out) and fully honors reduced-motion

## Colors
A scrambled-eggs palette: one saturated yolk accent over warm cream, toast, and cocoa neutrals, with a single sage green for positive notes.

### Primary
- **Yolk** (#f6c945): the action color — header band, Stir & scramble button, selected recipe chip, focus ring in the dark theme. Cocoa text always sits on yolk.

### Secondary
- **Toast** (#e8a33d): warm accent for the stirring animation (liquid and trail strokes) and hover warmth; never a text color on light surfaces.

### Tertiary
- **Sage** (#6f8060): positive, calm accents — the introduction-chain closure tint and the daisyUI accent role.

### Neutral
- **Egg** (#fff9e8): page background in the light theme.
- **Kitchen Surface** (#fffdf7): cards, chips, the table region — the "paper" components rest on.
- **Kitchen Soft** (#f3e7c7): the prep-station panel, icon tiles, zebra rows — one step deeper than surface.
- **Cocoa** (#2d251f): primary text on light surfaces; also the text color on yolk.
- **Crust** (#7a4e2d): icons, the light-theme focus ring, warm emphasis.
- **Kitchen Muted** (#6c5b4b): secondary text and descriptions — a crust tint, never gray.
- **Kitchen Line** (#d5c39e): all hairline borders.

Dark theme (`egg-dark`) remaps the same roles: background #211c18, surface #2d251f, soft #3a3127, ink #fff9e8, muted #d2c1aa, line #65513d, focus yolk; shadows deepen to rgb(0 0 0 / 0.2). Status colors come from the daisyUI semantic roles (info, success, warning, error) and appear only in banners, form states, and quality scoring.

### Named Rules
**The Yolk Rule.** Yolk is reserved for action and selection — the header band, the stir button, the selected chip, the dark-theme focus ring. If everything is yolk, nothing is; one yolk moment per view.

**The Warm Neutral Rule.** Every neutral carries warmth from the same toasted hue family. Pure gray, pure black, and pure white are never used, and muted text is tinted from crust rather than desaturated.

## Typography
**Display / Body Fonts:** Lilita One (self-hosted, OFL license, `public/fonts/LilitaOne-Regular.ttf`) for display; Inter with system-ui fallbacks for body. Lilita One is a chunky, rounded display face with a single 400 weight — it smiles; Inter stays neutral and highly legible at small sizes.

### Hierarchy
- **Display** (Lilita One 400, clamp(1.7rem, 3vw, 2.35rem), tracking -0.02em, line-height 1): the header brand only.
- **Headline** (Lilita One 400, clamp(1.55rem, 2.4vw, 2rem), tracking -0.01em): section headings such as "Your group" and "Recipe & settings".
- **Title** (Lilita One 400, 1.45rem): panel headings and the empty-state heading (1.4rem).
- **Body** (Inter, 1rem base; 0.86rem descriptions; 0.78rem meta): everything readable; weights 400–800 with 650–780 for emphasis. Inputs never go below 1rem.
- **Label** (Inter, 0.72–0.78rem, weight 650–750, kitchen-muted): field labels, counts, helper text.

### Named Rules
**The Two-Voice Rule.** Lilita One speaks only in the brand and headings; Inter carries all body copy, labels, and data. Never set paragraphs or table cells in the display face.

## Layout
A single centered container (max 1500px) holds a header band, the main workspace, and a quiet footer. The workspace is a two-column grid — prep column `minmax(0, 0.92fr)`, results column `minmax(0, 1.08fr)`, gap `clamp(1.25rem, 3vw, 2.25rem)` — collapsing to one column below 900px, where the stir dock becomes a fixed bottom bar respecting safe-area insets.

Spacing rhythm: main column gap 28px (1.75rem), panel padding 20px (1.25rem), inner section gap 16px (1rem), tight control groups 8px (0.5rem). Breakpoints observed: 1200px, 900px (layout collapse), 700px (header summary hides), 640px, 480px. The people table lives in its own scroll region (max height 420px) so long lists never stretch the page. Density is comfortable: generously separated sections, tight groups within them.

## Elevation & Depth
Soft-layered (confirmed): components rest on the counter with a hairline warm border plus one low ambient shadow. Hover lifts slightly; nothing bounces.

**Shadow Vocabulary:**
- **Card ambient** — `0 8px 22px rgb(45 37 31 / 0.07)` light, `0 8px 22px rgb(0 0 0 / 0.2)` dark: result cards, quality banner, chip and card surfaces.
- **Stir resting** — `0 6px 16px rgb(45 37 31 / 0.14)`; **stir hover** — `0 8px 20px rgb(45 37 31 / 0.18)`: the primary action only.
- **Brand egg** — `drop-shadow(0 4px 5px rgb(45 37 31 / 0.18))`: the header mascot.
- **Focus ring** — `outline: 3px solid var(--kitchen-focus)` with 3px offset (crust in light, yolk in dark): a ring, not a shadow, on every focus-visible control.

### Named Rules
**The Counter Rule.** Depth comes from one soft ambient shadow over a 1px warm border — paper on a counter, not floating glass. Hover states deepen the same shadow slightly; no component stacks multiple shadows or uses colored halos.

## Shapes
A four-step radius scale keeps the system soft but disciplined: 8px for fields and selector controls (daisyUI `--radius-field` / `--radius-selector`), 12px for buttons, inputs, and small surfaces, 14px for result cards, 16px for large panels (prep station, empty states, mixing bowls), and 999px pills for chips, count badges, and metric badges. Borders are always 1px solid kitchen-line; dashed borders signal optional or empty things (drop zones, empty states, the fixed Name chip, bye notices). No masks, clips, or decorative cutouts — the only clipping is the visually-hidden input technique for native radios.

## Components
**Stir button (signature).** The one big yolk moment: full-width, 54px tall, 12px radius, cocoa text on yolk with a cooking-pot icon, resting shadow that deepens on hover, disabled at 58% opacity with no shadow. Label names the action ("Stir & scramble").

**Recipe chips.** Small pills (999px) with a 16px icon and 0.84rem/700 label; surface background with a line border, yolk fill with cocoa border when selected; native radio inputs stay visually hidden but keyboard-operable, with the 3px focus ring on the chip. The selected recipe's description sits below the row in muted text.

**Criteria chips.** Smaller pills listing the group's columns; the fixed Name chip wears a dashed border, removable columns carry an 18–22px × button that tints error-red on hover (32px on coarse pointers).

**Result cards.** The card family — mixing bowls, gift circles, coffee tickets, seating tables, speed rounds — shares one anatomy: kitchen-surface fill, 1px line border, 14px radius, card ambient shadow, 16px padding. Mixing bowls add a signature cracked-egg rim (a 10px ellipse peeking above the card).

**Inputs and quick-add.** daisyUI bordered inputs at 8px radius, never below 1rem text; the quick-add bar pairs a flexible name input with Add and Paste list buttons, and Enter submits.

**Disclosures.** Full-width trigger rows with a 780-weight label, a count pill (surface fill, line border, tabular numerals), and a chevron that rotates 180° over 180ms ease-out; panels open below a hairline divider.

**People table.** daisyUI zebra table inside a bordered scroll region (12px radius, max 420px tall); sortable headers are buttons with arrow icons and `aria-sort`; row actions are ghost icon buttons (pencil, trash) with error-tinted delete.

**Quality banner.** A result-card variant with an overall score (tabular numerals), per-criterion progress bars colored by daisyUI success/warning/error roles, and a muted note when perfect balance is mathematically impossible.

## Do's and Don'ts
### Do:
- **Do** reserve yolk (#f6c945) for the primary action and selected states, with cocoa text on it.
- **Do** keep every neutral warm — egg, surface, soft, cocoa, and crust tints only.
- **Do** set display text in Lilita One and body text in Inter, at the observed sizes.
- **Do** use pills (999px) for small controls and 12–16px radii for cards and panels.
- **Do** keep transitions at 160ms ease-out (180ms for the chevron) and only under `prefers-reduced-motion: no-preference`.
- **Do** use the 3px kitchen-focus outline with 3px offset on every focus-visible control.

### Don't:
- **Don't** introduce pure gray, pure black, or pure white — every neutral carries warmth.
- **Don't** set body copy, labels, or table data in Lilita One; it is a display face only.
- **Don't** add gradients, gradient text, glassmorphism, or decorative blur — none exist in this system.
- **Don't** ship browser-default focus rings, selection colors, or scrollbars; use the kitchen tokens.
- **Don't** animate for users who prefer reduced motion; keep the interface static and remove artificial delays.
- **Don't** stack multiple shadows or use zero-offset colored halos; one ambient shadow per component.
