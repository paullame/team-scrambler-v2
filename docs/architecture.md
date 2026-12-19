# Team Scrambler — Architecture Documentation (C4 Model)

## C1: System Context

```mermaid
flowchart TB
    U[Organizer] -->|uploads CSV and configures a scenario| S[Team Scrambler SPA]
    S -->|displays and exports results| U
    S -->|reads| CSV[CSV files]
    S -->|writes| PNG[CSV and PNG downloads]
    CF[Cloudflare Workers Static Assets] -->|serves static assets| S
```

Team Scrambler is a client-side single-page application. Participant data and generated arrangements stay in browser memory; the application server only
serves static assets. Plausible collects aggregate usage analytics, not participant data.

## C2: Containers

```mermaid
flowchart TB
    Browser[Browser] --> CF[Cloudflare Workers Static Assets]
    CF --> AppContainer[React SPA]
    subgraph AppContainer[React SPA]
        UI[App and scenario-aware components]
        State[useAppState]
        Registry[Scenario registry]
        Core[Shared core modules]
        UI --> State
        UI --> Registry
        State --> Registry
        Registry --> Core
    end
    AppContainer --> Downloads[CSV and PNG exports]
    AppContainer --> Local[localStorage theme preference]
```

| Container | Technology | Responsibility |
| --- | --- | --- |
| React SPA | React 19, TypeScript, Vite, Tailwind CSS, daisyUI | CSV input, participant editing, scenario configuration, generation, result display, and export |
| Cloudflare Workers | Static Assets with SPA fallback | Production hosting and security headers |
| Browser storage | `localStorage` | Theme preference only; participant data is not persisted |

## C3: Application Components

```mermaid
flowchart TB
    App[App.tsx] --> State[useAppState.ts]
    App --> Recipes[ScenarioPicker + ExampleDatasetPicker]
    App --> Prep[CsvDropZone + ScenarioSettings]
    App --> Participants[PeopleTable + PairConstraintEditor]
    App --> Stir[useStirring.ts + StirringPot.tsx]
    App --> Results[ScenarioResults + scenario result views]
    State --> Registry[scenarios/index.ts]
    Registry --> Team[team-balancing]
    Registry --> Santa[secret-santa]
    Registry --> Coffee[coffee-roulette]
    Registry --> Chain[introduction-chain]
    Registry --> Seating[seating-plan]
    Registry --> Speed[speed-networking]
    Registry --> Core[core/constraints.ts + partition.ts + random.ts]
    Results --> Export[useExport.ts + csvExport.ts]
```

### State and run snapshots

`useAppState` owns:

- the participant list and derived criteria;
- the active example or custom dataset;
- the active scenario;
- independent configuration and pair-rule arrays for all six scenarios;
- a participant revision counter; and
- the current immutable `AnyScenarioRun`, or `null` when inputs are stale.

Changing participants, settings, rules, or the active scenario invalidates the current run. Deleting participants prunes dangling rules. Each scenario's
`generate` function snapshots its configuration and constraints into a schema-version-2 envelope containing `kind`, `seed`, `config`, `constraints`,
`participantRevision`, and `result`.

`useStirring` owns only the transient serving interaction. It lets the pot paint before solving, protects against repeat starts, cleans up frames and timers,
and holds a successful result for a one-second minimum. `useReducedMotion` removes that added delay and the spatial animation without changing the run snapshot.

Balanced Teams retains manual renaming, emoji cycling, and member moves. Moves are checked against the run's hard pair rules before the snapshot is updated.
Other scenario results are read-only.

### Scenario registry

`src/scenarios/index.ts` is the typed catalog and dispatch point. Every scenario implements:

```text
validate(participants, criteria, config, constraints) -> string[]
generate(participants, criteria, config, constraints, seed, participantRevision) -> ScenarioRun
```

| Module | Result shape | Solver responsibility |
| --- | --- | --- |
| `team-balancing/` | Teams plus quality metrics | Greedy soft balancing or constrained capacitated partitioning |
| `secret-santa/` | Gift assignments plus cycles | Directed permutation/cycle-cover search |
| `coffee-roulette/` | Pairs and an optional trio | Capacitated partitioning |
| `introduction-chain/` | One closed participant chain | Required-adjacency contraction and Hamiltonian-cycle search |
| `seating-plan/` | Tables plus quality metrics | Capacitated partitioning with soft balance costs |
| `speed-networking/` | Rounds of pairs and optional byes | Required-meeting assignment and per-round matching search |

### Shared core

- `core/csvParser.ts` parses and validates CSV input and derives participant/criterion data.
- `core/criteria.ts` provides canonical, locale-independent criterion normalization for solver comparisons.
- `core/constraints.ts` defines pair-rule validation, descriptions, and `ConstraintSolverError`.
- `core/partition.ts` implements exact group sizes, together-components, apart conflicts, and bounded constrained partitioning.
- `core/random.ts` provides the seeded PRNG and shuffle helpers.
- `core/csvExport.ts` serializes each result shape without losing scenario-specific fields.

Hard pair rules are validated before generation and checked again by solver result validation. Soft balance criteria only order valid choices. Constrained
searches have explicit node budgets; exhaustion raises an error rather than returning a partial or rule-violating result.

## C4: Code View

The TypeScript contracts are the code-level documentation. The most important entry points are:

- [`src/types.ts`](../src/types.ts): participants, criteria, and pair-rule primitives.
- [`src/scenarios/types.ts`](../src/scenarios/types.ts): the versioned run envelope and scenario definition contract.
- [`src/scenarios/index.ts`](../src/scenarios/index.ts): registry, validation, generation, and summaries.
- [`src/hooks/useAppState.ts`](../src/hooks/useAppState.ts): input/rule lifecycle and snapshot invalidation.
- [`src/hooks/useStirring.ts`](../src/hooks/useStirring.ts) and [`src/hooks/useReducedMotion.ts`](../src/hooks/useReducedMotion.ts): serving interaction timing and motion preferences.
- [`src/components/ScenarioResults.tsx`](../src/components/ScenarioResults.tsx) and [`src/components/results/`](../src/components/results/): result-shape dispatch and scenario-specific diagrams.

## Data Flow

```mermaid
flowchart LR
    CSV[CSV upload] --> Parser[csvParser]
    Examples[Office and GoT curated examples] --> People[Participants and criteria]
    Parser --> People
    People --> State[useAppState]
    Settings[Scenario settings and pair rules] --> State
    State --> Stir[Stirring interaction]
    Stir --> Validate[Scenario validation]
    Validate --> Generate[Seeded scenario generation]
    Generate --> Run[Schema-v2 run snapshot]
    Run --> Results[ScenarioResults]
    Run --> Export[CSV or PNG export]
    People -->|edit| State
    Settings -->|change| State
    State -->|invalidate| Run
```

## Deployment View

| Environment | Command | Hosting |
| --- | --- | --- |
| Development | `npm run dev` | Local Vite server |
| Production build | `npm run build` | Static build output |
| Deploy | `npm run deploy` | Cloudflare Workers Static Assets via `cf` |
| CI/CD | GitHub Actions | Checks, build, browser tests, and deployment on the configured main-branch workflow |

The application has no server-side solver or participant database. Deployment therefore does not change the solving or privacy model.

## Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Runtime/tooling | Node.js and npm | Development, typecheck, tests, and build |
| Framework | React 19 + TypeScript | UI and typed scenario contracts |
| Build | Vite 8 | Development server and production bundle |
| Styling | Tailwind CSS 4 + daisyUI 5 | Responsive light/dark interface |
| Testing | Vitest + Playwright | Unit, component, property, and browser coverage |
| Export | papaparse + html-to-image | CSV parsing and PNG rendering |
| Hosting | Cloudflare Workers Static Assets + `cf` | Static production delivery |

## Related Documents

- [Solver Families](SOLVER_FAMILIES.md) — graph models, hard/soft constraints, complexity, and bounded search.
- [Balanced Teams Algorithm](ALGORITHM.md) — the original cost function and quality scoring.
- [ADRs](./adr/) — architecture decisions, including scenario boundaries and seeded results.
- [README](../README.md) — usage and feature overview.
