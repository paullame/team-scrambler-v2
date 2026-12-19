# Team Scrambler

The **Team Scrambler** is a browser-based tool for mixing people into teams and other social formats. It supports balanced teams, Secret Santa, Coffee
Roulette, Introduction Chain, Seating Plan, and Speed Networking. Scenario settings control the shape of the result, while optional hard pair rules keep
people together or apart according to the active scenario. Balanced Teams and Seating Plan also provide soft balancing criteria and quality metrics.

## Overview

- React with TypeScript on the frontend
- Tailwind CSS and daisyUI for styling
- Vite for the development server and build
- Node.js for the TypeScript runtime and tooling
- Deployed on Cloudflare Workers (Static Assets) with the `cf` CLI

## Getting Started

### Install the dependencies

To install the dependencies, run the following command:

```sh
npm install
```

### Run the dev server with vite

The app uses a Vite dev server to run in development mode. To start the dev server, run the following command:

```sh
npm run dev
```

### Build the app

To build the app for production, run the following command:

```sh
npm run build
```

### Deploy to Cloudflare

To deploy to Cloudflare Workers, run:

```sh
npm run deploy
```

### Running Tests

To run the unit and component tests, use the following command:

```sh
npm test
```

Run the browser workflows with `npm run test:e2e`.

## Features

### Scenario catalog

| Scenario | What it generates | Solver lens |
| --- | --- | --- |
| **Balanced Teams** | Capacity-limited teams with optional soft balance criteria | Partitioning |
| **Secret Santa** | Directed gift assignments and gift circles, with optional mutual pairs | Permutations and cycle covers |
| **Coffee Roulette** | Random pairs, plus one trio for an odd number of people | Partitioning |
| **Introduction Chain** | One closed order in which each person introduces the next | Directed matching and Hamiltonian cycles |
| **Seating Plan** | Capacity-limited tables with optional soft balance criteria | Partitioning |
| **Speed Networking** | Repeat-free pairing rounds with balanced byes for odd groups | Multi-round scheduling |

Each scenario keeps independent settings and pair rules. Generated runs snapshot the seed, configuration, rules, and participant revision; editing an input
invalidates the current result so stale results are not exported.

### Hard pair rules

The Relationship rules disclosure in the prep station includes a mode-aware pair-rule editor and a clear-rules action:

- **Group scenarios:** must be in the same group or different groups.
- **Speed Networking:** must meet at least once or must never meet.
- **Secret Santa:** must or must not gift in a specified direction; symmetric rules apply to both directions.
- **Introduction Chain:** must or must not be adjacent, with optional direction for who introduces whom. The last-to-first link counts.

Hard rules are never silently relaxed. If the rules and settings are contradictory, or a bounded search cannot find a valid result, the app reports an error
instead of returning an invalid arrangement. See [the solver-family guide](docs/SOLVER_FAMILIES.md) for semantics, feasibility, and search limits.

### CSV Import and example ingredients

- Drag-and-drop or click-to-upload a CSV file in the prep station.
- Automatically detects name columns (`firstName`/`lastName`, `displayName`, `fullName`, `email`) and treats all other columns as balance criteria.
- Loads the 20-person Office basics example on first open so the tool is immediately usable.
- Offers a 21-character Game of Thrones example with seven editable, fan-curated relationship rules for every scenario. These demonstrate the solvers; they
  are not canonical assignment advice.
- Parse error messages are displayed inline.
- Completely blank rows are ignored; imports are limited to 5 MB and 5,000 participants.

### Individuals Table

- Displays all imported people in a sortable table inside the collapsible People disclosure.
- Inline row editing: add, edit, and delete rows directly in the table.
- Column headers are derived from the CSV — no configuration needed.
- Datalist hints suggest known values when editing a criterion cell.

### Scenario Settings

- Choose a scenario from the native-radio recipe rail; each scenario exposes only its relevant settings.
- Balanced Teams and Seating Plan choose between **number of groups** mode or **group size** mode and offer checkbox-selected soft balance criteria.
- Secret Santa controls whether mutual gift pairs are allowed; Speed Networking controls the number of rounds.
- Stir & scramble validates the active scenario and its pair rules before creating a new seeded result. The wooden-spoon animation has a one-second minimum;
  reduced-motion users get static status feedback without the added delay.

### Solving and reproducibility

The app uses constructive fast paths for unconstrained inputs and seeded, bounded backtracking for constrained cases. The four solver lenses are:

1. **Partitioning** for teams, coffee pairs, and tables.
2. **Permutations and cycle covers** for Secret Santa.
3. **Directed matching with a Hamiltonian-cycle constraint** for Introduction Chain.
4. **Multi-round matching schedules** for Speed Networking.

Pair rules are hard constraints; balance criteria are soft objectives. Search exhaustion is reported honestly and is not treated as proof of infeasibility.
See [the solver-family guide](docs/SOLVER_FAMILIES.md) for graph models and complexity, and [the Balanced Teams algorithm specification](docs/ALGORITHM.md)
for its cost function and quality scoring.

### Results

- Balanced Teams appear as editable mixing bowls; Seating Plan includes a top-down seating map.
- Secret Santa shows directed gift circles; Coffee Roulette shows pair/trio tickets.
- Introduction Chain shows a closed-loop stepper; Speed Networking shows a round timeline, pairing grid, and byes.
- Balanced Teams bowls include per-criterion ratio badges, inline renaming, emoji cycling, drag-and-drop member moves, and a keyboard/touch “Move…” control.
- Manual team moves are rejected when they would violate a hard pair rule; other scenario results are read-only.

### Balance Quality Report

Shown after Balanced Teams or Seating Plan generation, above the result diagram:

- **Overall score** (0–100%) — mean of per-criterion scores
- **Per-criterion score** with a colour-coded progress bar (green / yellow / red)
- Scoring mode is selected automatically by cardinality:
  - **Ratio mode** (few distinct values, e.g. gender) — measures whether each team reflects global proportions
  - **Diversity mode** (many distinct values, e.g. entity, department) — measures what fraction of all distinct values appear in each team
- Scores are normalised to the _best achievable_ result given integer constraints, not to a theoretical perfect — 100% means the algorithm did as well as
  mathematically possible
- A warning icon and visible note highlight criteria where perfect balance is impossible (e.g. not enough representatives to place one in every team)

### Export

- **Export CSV** — scenario-aware rows: team/table/group membership, gift recipient and circle, introduction position and target, or round/partner/status.
- **Export PNG** — snapshot of the visible result container, downloaded as a `.png` image.
- Both buttons are disabled until a result has been generated and while a new result is stirring. Export uses the current immutable run snapshot.

### Look & Feel

- Scrambled-eggs-inspired yolk yellow, warm egg surfaces, cocoa text, and a self-hosted Lilita One display face.
- Light / dark theme toggle, preference persisted in `localStorage` under the existing `egg` and `egg-dark` theme IDs.
- Native-radio recipe rail above a split prep station and serving counter; the layout becomes one column on narrow screens.
- A reachable mobile Stir & scramble action respects safe-area insets, and a wooden spoon stirs the pot after each valid attempt.
- Spatial animation is opt-in through `prefers-reduced-motion: no-preference`; reduced motion keeps the interface static and removes the artificial delay.

## Privacy

Participant CSV data and generated arrangements remain in the browser and are not uploaded to the application server. The page uses Plausible for aggregate usage
analytics; participant data is not included in those events.

## Quality checks

Run the same checks as CI with:

```sh
npm run ci
```

This checks formatting, lint, types, unit and component tests, the production build, and the Playwright browser workflows.
