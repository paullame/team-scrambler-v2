# ADR 0010: Hard Pair Rules and Bounded Scenario Solvers

- **Status**: Accepted
- **Date**: 2026-12-19

## Context

Team Scrambler began with Balanced Teams, where a greedy cost function could optimize soft balance criteria. The expanded scenario catalog introduces directed
assignments, closed chains, and multi-round schedules. Users also need rules such as “X and Y must not share a team” or “X must not gift Y.”

Treating those rules as soft penalties would make the output misleading: a result could look successful while violating an explicit requirement. At the same
time, replacing every fast constructive algorithm with a general-purpose optimizer would make common cases slower and would not guarantee a solution for
NP-hard problem shapes.

## Decision

Use a shared, scenario-aware `PairConstraint` model with `together`/`apart` kinds and `symmetric`/`directed` direction. Group and meeting scenarios accept
symmetric rules; gift and introduction scenarios also accept directed rules. Validation and result checking interpret the same rule according to the active
scenario.

Treat pair rules and scenario invariants as **hard constraints**. Keep balance criteria as **soft objectives**. Preserve seeded constructive fast paths for
unconstrained inputs, and use seeded, bounded backtracking with preprocessing and forward checking for constrained inputs:

- union-find components and conflict checks for capacitated partitioning;
- recipient/edge tracking for Secret Santa permutations;
- required-adjacency segment contraction for Introduction Chain; and
- required-meeting assignment plus actual per-round matching for Speed Networking.

Each scenario generates a schema-version-2 snapshot containing its seed, configuration, constraints, and participant revision. Invalid rules, infeasible
settings, and exhausted searches raise `ConstraintSolverError`; the application reports the error and does not return a partial or rule-violating result.

## Consequences

### Positive

- All six scenarios share rule editing, validation, snapshot invalidation, and export infrastructure without sharing an incorrect universal result shape.
- Common unconstrained cases retain simple, fast, reproducible algorithms.
- Hard requirements are explicit and testable, and manual team moves cannot bypass them.
- Search limits and feasibility errors are visible to users instead of being hidden by relaxed constraints.

### Negative

- Constrained problems can still require exponential search. A node budget can report that no result was found even when a valid result exists outside the
  explored budget; the error message must not claim mathematical infeasibility in that case.
- Direction semantics require scenario-specific explanation, especially symmetric gift rules versus symmetric introduction adjacency.
- More solver paths require focused, property, differential, and browser tests to protect both validity and feasibility.

## Alternatives Considered

1. **Soft penalties for pair rules**: simpler to add to the original greedy cost function, but rejected because explicit user requirements could be violated.
2. **A single general optimizer for every scenario**: rejected because it would discard useful constructive fast paths and obscure the different graph models.
3. **Unbounded exhaustive search**: rejected because Hamiltonian cycles, constrained partitioning, and multi-round scheduling can grow exponentially and freeze
   the browser. Bounded search with an honest error is the chosen trade-off.
