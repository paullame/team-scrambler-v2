# From Team Scrambler to Four Solver Families

Team Scrambler started with a seemingly simple request: divide a list of people into balanced teams. Adding Secret Santa, Coffee Roulette, Introduction Chain, Seating Plan, and Speed Networking turned that request into a small tour of constraint solving.

The useful lesson is that the UI label does not determine the algorithm. The same list of people becomes a different mathematical object depending on what a result means:

| Scenario | Result meaning | Primary solver family |
| --- | --- | --- |
| Balanced Teams | Every person belongs to one capacity-limited team | Partitioning |
| Coffee Roulette | Every person belongs to one pair, with one trio for an odd group | Partitioning |
| Seating Plan | Every person belongs to one capacity-limited table | Partitioning |
| Secret Santa | Every person gives exactly one gift and receives exactly one gift | Permutations and cycle covers |
| Introduction Chain | Every person introduces exactly one next person, forming one closed chain | Directed matching plus a Hamiltonian-cycle constraint |
| Speed Networking | People meet in pairs over several repeat-free rounds | Multi-round scheduling |

These families overlap. A Secret Santa assignment is also a directed matching, and every Speed Networking round is a matching. The four lenses are useful because they highlight different constraints and different failure modes.

## The shared input: people, settings, and hard pair rules

Every scenario receives the same participant list and a scenario-specific configuration. It can also receive pair rules. A rule has two participants, a kind (`together` or `apart`), and a direction (`symmetric` or `directed`). Its meaning depends on the active scenario:

| Semantics | `together` | `apart` | Direction |
| --- | --- | --- | --- |
| Group (teams, coffee, tables) | Be in the same group | Be in different groups | Symmetric only |
| Meeting (Speed Networking) | Meet in at least one round | Never meet | Symmetric only |
| Gift (Secret Santa) | Require the specified gift edge; symmetric means both directions | Forbid the specified gift edge; symmetric means neither direction | Directed or symmetric |
| Introduction (Introduction Chain) | Be adjacent; symmetric allows either orientation | Do not be adjacent; symmetric forbids both orientations | Directed or symmetric |

For Introduction Chain, the link from the last person back to the first is a real adjacency. A directed rule `A -> B` means that A immediately introduces B, not merely that A and B appear next to each other in a list.

Pair rules are **hard constraints**. A solver must not return a result that violates one. Balance criteria are different: they are **soft objectives** used to choose among otherwise valid arrangements. A high balance score is desirable, but it never permits a hard-rule violation.

The shared validation layer rejects unknown participants, self-rules, unsupported one-way rules, duplicates, and contradictions that can be proven from the rules alone. Scenario validation adds feasibility checks such as capacity limits, required-degree limits, and closed introduction subcircles.

## 1. Partitioning: assign vertices to capacitated groups

### The graph model

Start with one vertex per person. A partition assigns every vertex to exactly one group, and each group has a capacity.

- A symmetric `together` rule says two vertices must have the same group label.
- A symmetric `apart` rule says two vertices must have different labels.
- Balance criteria describe desirable distributions of labels such as department or experience level; they do not change the hard feasibility problem.

Balanced Teams and Seating Plan generalize the capacities and add soft balance objectives. Coffee Roulette is a particularly small partition problem: all groups have size two except one size-three group when the participant count is odd.

### The constructive fast path

With no pair rules, the solver shuffles participants with the supplied seed and greedily assigns them to groups. The cost function favors smaller groups and penalizes over-representation of a criterion value. This keeps the common case fast and makes the result reproducible.

The original Balanced Teams assignment path is approximately `O(n * T * k)` for `n` people, `T` teams, and `k` active criteria. The shared grouping code also supports exact group-size arrays for Coffee Roulette and Seating Plan.

### The constrained path

Pair rules change the problem from greedy assignment to constrained partitioning:

1. Union-find combines transitive `together` rules into atomic components. If A must be with B and B with C, all three must move as one component.
2. An `apart` rule inside one component is an immediate contradiction.
3. Apart rules between components become conflict edges.
4. A seeded backtracking search assigns whole components to groups, respecting remaining capacities and conflicts. Forward checking rejects branches that leave an unassigned component with no feasible group.
5. Soft balance costs order the choices, but never override capacity or conflict checks.

This is a small example of a general trade-off: preprocessing can make a search much smaller, but the worst case remains exponential. The partition search stops after 100,000 search nodes by default and reports a search-limit error rather than returning an invalid grouping.

### Feasibility examples

- A together component larger than every available group cannot be placed.
- A together chain A-B-C plus an apart rule A-C is impossible.
- Two people who must be apart cannot be placed in a single pair.
- A valid soft-balance score cannot rescue any of these cases.

## 2. Permutations and cycle covers: Secret Santa

### The graph model

Represent a gift assignment as a directed edge from giver to recipient. Every vertex has exactly one outgoing edge and exactly one incoming edge. In mathematical terms, the assignment is a permutation of the participants, or a directed 1-regular graph.

Additional rules shape the permutation:

- No self-gifts means no fixed points.
- Disallowing mutual pairs forbids directed 2-cycles.
- Multiple cycles are allowed; a single circle is only one possible result.
- A directed apart rule removes one possible edge. A symmetric apart rule removes both orientations.
- A directed together rule requires one edge. A symmetric together rule requires both edges, so it conflicts with the no-mutual setting.

This is why Secret Santa is related to derangements and cycle covers, not just random shuffling. A random shuffle can be repaired into a valid assignment, but required and forbidden edges make the problem a constrained matching search.

### The algorithms

The unconstrained path tries seeded shuffles and falls back to a single circle. It validates the resulting assignment before returning it. The minimum group size is three when mutual pairs are disabled and two when they are allowed.

The constrained path uses seeded backtracking over givers. It tracks used recipients, required outgoing and incoming edges, forbidden edges, and the mutual-pair setting. Minimum-remaining-values ordering chooses the most constrained giver next, and forward checking prunes branches with no available recipient. The search limit is 200,000 nodes.

The worst case is exponential, although the unconstrained constructive path is linear apart from a bounded number of shuffle attempts. A search-limit message means that no assignment was found within the budget; it is not a mathematical proof of infeasibility.

## 3. Directed k-matching and Hamiltonian chains: Introduction Chain

### The graph model

A directed k-matching gives each vertex a prescribed number of outgoing and incoming edges. Introduction Chain uses `k = 1`: each person introduces one person and is introduced by one person.

That condition alone still permits several disconnected circles. Introduction Chain adds the crucial connectivity requirement: all participants must form **one** closed chain. In graph terminology, the result is a directed Hamiltonian cycle, with pair rules restricting which edges may or must be used.

This distinguishes it from Secret Santa. Both have one outgoing and one incoming edge per person; Introduction Chain additionally forbids proper subcircles.

### Contracting required adjacencies

A naive search over every permutation quickly becomes impractical. The constrained solver first builds an undirected graph of required adjacencies:

- A component with more than two required neighbors is impossible.
- A proper closed component is a closed subcircle and cannot be part of one larger chain.
- A path component must remain contiguous in any valid chain, so it can be contracted into a segment.
- Each segment has at most two orientations. Directed rules and apart rules filter orientations that cannot work.

The search then orders the segments and chooses their orientations, checking the connections between segments and the final last-to-first connection. A complete required cycle has only its two possible orientations to check. The search is seeded and capped at 200,000 nodes.

The two-person case is a useful boundary case: the closing link means reciprocal directed introductions can both be satisfied. In a larger chain, reciprocal required introductions would form an invalid two-person subcircle.

Finding a Hamiltonian cycle is NP-complete in general. Contraction and forward checking handle structured rules well, but the bounded search is intentionally not presented as a universal polynomial-time solver.

## 4. Multi-round scheduling: Speed Networking

### The graph model

Each Speed Networking round is a matching: participant pairs are edges, and no vertex appears in more than one edge in that round. Across rounds, the schedule adds three more requirements:

1. No pair may meet twice.
2. A together rule requires its edge to occur in at least one round; an apart rule forbids it everywhere.
3. For an odd number of participants, one person has a bye in each round, and bye counts must differ by at most one.

With no repeated pairs, an even group of `n` people can have at most `n - 1` rounds; an odd group can have at most `n` rounds. These are the same counts familiar from round-robin tournament scheduling and edge coloring.

### The algorithms

The unconstrained path uses the circle method. It fixes one position and rotates the others, producing repeat-free rounds and rotating the bye for odd groups.

The constrained path does not assume that a precomputed whole-round template will work. It first assigns required meetings to rounds, then searches for an actual matching in each round. The search tracks previously used pairs, fixed required edges, forbidden edges, remaining capacities, and bye usage. Required edges are ordered by degree and seeded rank, and forward checking prunes impossible assignments. The limit is 300,000 nodes, reduced to 100,000 for groups larger than 200 people.

This distinction matters: rejecting a few whole-round templates can falsely declare a feasible schedule impossible. Searching the actual pairings allows required meetings to share a round when they are disjoint and allows the remaining participants to be paired around them.

## Hard constraints, soft objectives, and honest failure

The implementation follows four rules that are useful beyond this project:

1. **Keep fast paths constructive.** Unconstrained cases use shuffles, greedy assignment, or the circle method instead of invoking a general search.
2. **Make hard failures explicit.** Invalid rules and exhausted searches raise `ConstraintSolverError`; the UI does not silently drop a rule or return a partial arrangement.
3. **Validate the result independently.** Solvers check participation, capacities or degree conditions, repeated edges, and every pair rule before returning.
4. **Do not confuse bounded search with a proof.** “No valid arrangement was found within the search limit” tells the user to relax rules or settings. It does not claim that no arrangement exists.

## Reproducibility and testing

Every generated run uses schema version 2 and snapshots the scenario kind, seed, configuration, pair rules, and participant revision. The same participant order, snapshots, seed, and code version produce the same seeded search decisions. Criterion normalization trims values and uses locale-independent lowercasing for solver comparisons; locale-aware display sorting is not a source of assignment randomness.

A CSV re-import creates fresh participant IDs, so reproducibility means reproducing the same participant snapshot, not merely uploading the same text under a new import.

Tests cover three complementary levels:

- focused examples for each scenario and feasibility boundary;
- seeded invariant sweeps over group sizes and seeds;
- browser workflows for generation, export, and result invalidation.

During development, small constrained cases were also compared with exhaustive enumeration. That differential approach is particularly useful for finding both kinds of solver bug: returning an invalid arrangement and rejecting an arrangement that actually exists.

## Where to look in the code

- Shared rules and validation: [`src/core/constraints.ts`](../src/core/constraints.ts)
- Capacitated partitioning: [`src/core/partition.ts`](../src/core/partition.ts)
- Seeded random utilities: [`src/core/random.ts`](../src/core/random.ts)
- Scenario registry and versioned dispatch: [`src/scenarios/index.ts`](../src/scenarios/index.ts)
- Individual solvers: [`src/scenarios/`](../src/scenarios/)
- Focused and property tests: [`src/scenarios/scenarioSolvers.test.ts`](../src/scenarios/scenarioSolvers.test.ts), [`src/scenarios/scenarioProperties.test.ts`](../src/scenarios/scenarioProperties.test.ts), and [`src/scenarios/reviewRegressions.test.ts`](../src/scenarios/reviewRegressions.test.ts)

The broader Balanced Teams cost function and quality-score normalization are documented separately in [ALGORITHM.md](ALGORITHM.md).
