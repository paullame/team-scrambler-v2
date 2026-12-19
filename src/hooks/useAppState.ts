import { useState } from "react";
import exampleCsv from "../../data/example.csv?raw";
import gotCsv from "../../data/got-characters.csv?raw";
import { parseCSV } from "../core/csvParser.ts";
import { createGotScenarioConstraints } from "../data/gotPresets.ts";
import type { ExampleDatasetId } from "../data/exampleDatasets.ts";
import { refreshCriteriaValues } from "../core/criteria.ts";
import { validateGroupingConstraints } from "../core/partition.ts";
import { createRandomSeed } from "../core/random.ts";
import { createDefaultScenarioConfigs, emptyScenarioConstraints, generateScenario, scenarioRegistry, validateScenario } from "../scenarios/index.ts";
import type { AnyScenarioRun, ScenarioConfig, ScenarioConfigs, ScenarioId } from "../scenarios/index.ts";
import { computeQuality, TEAM_EMOJIS, withMetrics } from "../scenarios/team-balancing/index.ts";
import type { ScramblerConfig } from "../scenarios/team-balancing/types.ts";
import type { CriteriaField, PairConstraint, Participant } from "../types.ts";

const DEFAULT_PARSED = parseCSV(exampleCsv);
const GOT_PARSED = parseCSV(gotCsv);
const DEFAULT_FILE_NAME = "example.csv";

/** Owns input state, per-scenario settings and rules, and immutable generated results. */
export function useAppState() {
  const [fileName, setFileName] = useState(DEFAULT_FILE_NAME);
  const [exampleId, setExampleId] = useState<ExampleDatasetId | "custom">("office");
  const [parseError, setParseError] = useState<string>();
  const [people, setPeopleState] = useState<Participant[]>(DEFAULT_PARSED.people);
  const [criteria, setCriteria] = useState<CriteriaField[]>(DEFAULT_PARSED.criteria);
  const [activeScenario, setActiveScenarioState] = useState<ScenarioId>("team-balancing");
  const [configs, setConfigs] = useState<ScenarioConfigs>(() => createDefaultScenarioConfigs(DEFAULT_PARSED.criteria, DEFAULT_PARSED.people.length));
  const [constraintsByScenario, setConstraintsByScenario] = useState<Record<ScenarioId, PairConstraint[]>>(emptyScenarioConstraints);
  const [participantRevision, setParticipantRevision] = useState(0);
  const [run, setRun] = useState<AnyScenarioRun | null>(null);

  const constraints = constraintsByScenario[activeScenario];
  const teams = run?.kind === "team-balancing" ? run.result.teams : [];
  const quality = run?.kind === "team-balancing" ? run.result.quality : null;

  function invalidate() {
    setRun(null);
    setParseError(undefined);
  }

  function setActiveScenario(next: ScenarioId) {
    setActiveScenarioState(next);
    invalidate();
  }

  function setScenarioConfig(id: ScenarioId, next: ScenarioConfig) {
    setConfigs((current) => ({ ...current, [id]: next }) as ScenarioConfigs);
    invalidate();
  }

  /** Compatibility helper for the original team-only settings component. */
  function setConfig(next: ScramblerConfig) {
    setScenarioConfig("team-balancing", next);
  }

  function setConstraints(next: PairConstraint[]) {
    setConstraintsByScenario((current) => ({ ...current, [activeScenario]: next }));
    invalidate();
  }

  function pruneConstraints(nextPeople: Participant[]) {
    const ids = new Set(nextPeople.map((participant) => participant.id));
    setConstraintsByScenario(
      (current) =>
        Object.fromEntries(
          Object.entries(current).map(([id, rules]) => [id, rules.filter((rule) => ids.has(rule.firstId) && ids.has(rule.secondId))]),
        ) as Record<ScenarioId, PairConstraint[]>,
    );
  }

  function setPeople(nextPeople: Participant[]) {
    setPeopleState(nextPeople);
    setCriteria((current) => refreshCriteriaValues(nextPeople, current));
    setParticipantRevision((revision) => revision + 1);
    pruneConstraints(nextPeople);
    invalidate();
  }

  function handleLoadExample(id: ExampleDatasetId) {
    const parsed = id === "got" ? GOT_PARSED : DEFAULT_PARSED;
    setPeopleState(parsed.people);
    setCriteria(parsed.criteria);
    setConfigs(createDefaultScenarioConfigs(parsed.criteria, parsed.people.length));
    setConstraintsByScenario(id === "got" ? createGotScenarioConstraints(parsed.people) : emptyScenarioConstraints());
    setParticipantRevision((revision) => revision + 1);
    setRun(null);
    setFileName(id === "got" ? "got-characters.csv" : DEFAULT_FILE_NAME);
    setExampleId(id);
    setParseError(undefined);
  }

  function handleLoad(text: string, name: string) {
    try {
      const parsed = parseCSV(text);
      setPeopleState(parsed.people);
      setCriteria(parsed.criteria);
      setConfigs(createDefaultScenarioConfigs(parsed.criteria, parsed.people.length));
      setConstraintsByScenario(emptyScenarioConstraints());
      setParticipantRevision((revision) => revision + 1);
      setRun(null);
      setFileName(name);
      setExampleId("custom");
      setParseError(undefined);
    } catch (error) {
      setParseError(error instanceof Error ? error.message : "Failed to parse CSV. Check the file and try again.");
    }
  }

  function handleScramble(seed = createRandomSeed()) {
    const errors = validateScenario(activeScenario, people, criteria, configs, constraints);
    if (errors.length > 0) {
      setRun(null);
      setParseError(errors[0]);
      return false;
    }
    try {
      setRun(generateScenario(activeScenario, people, criteria, configs, constraints, seed, participantRevision));
      setParseError(undefined);
      return true;
    } catch (error) {
      setRun(null);
      setParseError(error instanceof Error ? error.message : "The scenario could not be generated. Relax the settings or pair rules and try again.");
      return false;
    }
  }

  function updateTeams(
    update: (
      teams: Extract<AnyScenarioRun, { kind: "team-balancing" }>["result"]["teams"],
    ) => Extract<AnyScenarioRun, { kind: "team-balancing" }>["result"]["teams"],
  ) {
    setRun((current) => {
      if (current?.kind !== "team-balancing") return current;
      const updatedTeams = withMetrics(update(current.result.teams), criteria, current.config.balanceCriteria);
      const errors = validateGroupingConstraints(
        current.constraints,
        updatedTeams.map((team) => team.members),
      );
      if (errors.length > 0) {
        setParseError(errors[0]);
        return current;
      }
      setParseError(undefined);
      return {
        ...current,
        result: {
          teams: updatedTeams,
          quality: computeQuality(updatedTeams, current.config.balanceCriteria, criteria),
        },
      };
    });
  }

  function handleRename(teamId: string, name: string) {
    updateTeams((current) => current.map((team) => (team.id === teamId ? { ...team, name } : team)));
  }

  function handleCycleEmoji(teamId: string) {
    updateTeams((current) =>
      current.map((team) => {
        if (team.id !== teamId) return team;
        const index = TEAM_EMOJIS.indexOf(team.emoji);
        return { ...team, emoji: TEAM_EMOJIS[(index + 1) % TEAM_EMOJIS.length] };
      }),
    );
  }

  function handleMoveMember(memberId: string, fromTeamId: string, toTeamId: string) {
    updateTeams((current) => {
      const source = current.find((team) => team.id === fromTeamId);
      const destination = current.find((team) => team.id === toTeamId);
      const member = source?.members.find((candidate) => candidate.id === memberId);
      if (!source || !destination || !member || source.id === destination.id) return current;
      return current.map((team) => {
        if (team.id === source.id) return { ...team, members: team.members.filter((candidate) => candidate.id !== member.id) };
        if (team.id === destination.id) return { ...team, members: [...team.members, member] };
        return team;
      });
    });
  }

  return {
    fileName,
    exampleId,
    parseError,
    people,
    setPeople,
    criteria,
    activeScenario,
    setActiveScenario,
    configs,
    setScenarioConfig,
    config: configs["team-balancing"],
    setConfig,
    constraints,
    setConstraints,
    teams,
    quality,
    run,
    handleLoad,
    handleLoadExample,
    handleScramble,
    handleRename,
    handleCycleEmoji,
    handleMoveMember,
    scenarioLabel: scenarioRegistry[activeScenario].label,
  };
}
