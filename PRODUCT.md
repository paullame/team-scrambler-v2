# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two equally first-class audiences (confirmed):

- **Work organizers** — HR, team leads, teachers — who bring a list of colleagues, often as a CSV with characteristics (gender, entity, department), and need fair, balanced groups.
- **Social organizers** — friends, clubs, families — who type names by hand for formats like Secret Santa, Coffee Roulette, or Seating Plan.

Both arrive with the same job: turn a real group of people into a trustworthy arrangement quickly, without accounts and without anyone's data leaving the browser.

## Product Purpose

Mix a group of people into fair social formats — Balanced Teams, Secret Santa, Coffee Roulette, Introduction Chain, Seating Plan, Speed Networking — with optional hard pair rules and optional soft balancing criteria. Success means an organizer goes from "I have a group" to a correct, exportable result in minutes, on desktop or mobile web.

The product is becoming **a public tool people rely on** (confirmed), not just a personal utility; growth work such as SEO and PWA is on the roadmap (PLAN.md).

## Positioning

Runs entirely in the browser: free, no accounts, no server storage of participant data. Six solver-backed formats in one tool, each with independent settings and per-recipe pair rules. Repo-documented solver contract: hard rules are honored exactly — contradictory or infeasible input produces an honest error, never a silently relaxed arrangement — and seeded runs are reproducible and invalidate when inputs change.

## Operating Context

The organizer prepares the group (quick-add names, paste a list, or import a CSV), optionally defines characteristic columns and relationship rules, picks a recipe, adjusts its settings, stirs, reviews the result, and exports CSV or PNG to share outside the app. The page uses Plausible for aggregate usage analytics; participant data is never included in those events (README privacy section).

## Capabilities and Constraints

Confirmed commitments (interview):

- Client-side only: participant data never leaves the browser; no accounts, no sign-up.
- Free to use: no pricing, paywalls, or feature gates.
- CSV import stays first-class alongside manual entry (quick-add, paste list, hand-defined columns).
- Optional auto-balancing stays available: groups can be made diverse/balanced based on user-provided criteria columns.

Capabilities (repo evidence):

- Six scenarios with independent settings and per-recipe hard pair rules; Balancing and Seating Plan add soft balance criteria with quality metrics.
- CSV import up to 5 MB / 5,000 participants with automatic name-column detection; two example datasets (Office basics, Game of Thrones with fan-curated rules).
- Seeded, reproducible runs; editing any input invalidates the current result so stale results are never exported.
- Export CSV (scenario-aware rows) and PNG (result snapshot); light/dark themes; reduced-motion support.

## Brand Commitments

- Name: **Team Scrambler**; tagline "Good people, well mixed."
- Voice: kitchen metaphors in copy ("Stir & scramble", "Your group", "Recipe & settings", "Nothing plated yet", "This recipe needs another look").
- Mascot asset: egg icon (`public/android-icon-192x192.png` and related icons).

## Evidence on Hand

- `README.md` — feature and privacy documentation (note: its UI description predates the group-first redesign).
- `docs/ALGORITHM.md`, `docs/SOLVER_FAMILIES.md`, `docs/architecture.md`, `docs/adr/` — solver and architecture documentation.
- `data/example.csv` (20-person office dataset), `data/got-characters.csv` (21 characters, 7 fan-curated rules).
- `PLAN.md` — roadmap: testing/edge cases, SEO improvements, PWA.
- No testimonials, press, or case studies on hand; do not fabricate them.

## Product Principles

1. **Both audiences first-class.** Work teams and social groups get equal footing in every flow; neither is the "advanced" path.
2. **Private by construction.** Participant data never leaves the browser; no accounts, no uploads, no exceptions.
3. **Free and open access.** No paywalls, sign-up gates, or feature tiers.
4. **Many ways in, one rigorous result.** Manual entry, paste, and CSV all lead to the same rule-respecting solvers; balancing is optional but honored exactly when used.
5. **Built to be relied on.** As a public tool: honest errors over silent relaxation, reproducible seeded results, exportable outputs.

## Accessibility & Inclusion

Known provisions (repo evidence): reduced-motion support via `prefers-reduced-motion`, keyboard-operable native radio/checkbox controls, focus management after stirring, skip link, ARIA live regions for result announcements, mobile safe-area handling, `dir="auto"` for RTL text. No formal accessibility standard (e.g. WCAG target) has been established yet.
