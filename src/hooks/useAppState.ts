import { useEffect, useState } from "react";
import exampleCsv from "../../data/example.csv?raw";
import gotCsv from "../../data/got-characters.csv?raw";
import { MissingNameColumnError, parseCSV } from "../core/csvParser.ts";
import { clearPersistedGroup, loadPersistedGroup, savePersistedGroup } from "../core/persistence.ts";
import { createGotScenarioConstraints } from "../data/gotPresets.ts";
import { exampleDatasetOptions } from "../data/exampleDatasets.ts";
import type { ExampleDatasetId } from "../data/exampleDatasets.ts";
import { normalizeCriterionValue, refreshCriteriaValues } from "../core/criteria.ts";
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

export type ErrorSource = "csv" | "validation" | "solver" | "move";

export interface ScramblerError {
  source: ErrorSource;
  messages: string[];
}

interface GroupSnapshot {
  people: Participant[];
  criteria: CriteriaField[];
  configs: ScenarioConfigs;
  constraintsByScenario: Record<ScenarioId, PairConstraint[]>;
  participantRevision: number;
  fileName: string;
  exampleId: ExampleDatasetId | "custom";
  run: AnyScenarioRun | null;
  runStale: boolean;
}

interface UndoNotice {
  message: string;
  snapshot: GroupSnapshot;
}

function criterionKey(label: string, existing: CriteriaField[]): string {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "column";
  let key = base;
  let suffix = 2;
  while (existing.some((criterion) => criterion.key === key)) key = `${base}-${suffix++}`;
  return key;
}

/** Owns input state, per-scenario settings and rules, and immutable generated results. */
export function useAppState() {
  // Restored once, before first render; null when storage is empty, corrupt, or unavailable.
  const [restored] = useState(loadPersistedGroup);
  const restoredScenario: ScenarioId = restored && restored.activeScenario in scenarioRegistry ? restored.activeScenario : "team-balancing";
  const restoredExampleId: ExampleDatasetId | "custom" = restored?.exampleId === "office" || restored?.exampleId === "got" ? restored.exampleId : "custom";

  const [fileName, setFileName] = useState(restored?.fileName ?? "");
  const [exampleId, setExampleId] = useState<ExampleDatasetId | "custom">(restoredExampleId);
  const [error, setError] = useState<ScramblerError | null>(null);
  const [pendingMapping, setPendingMapping] = useState<{ text: string; fileName: string; headers: string[] }>();
  const [importNotice, setImportNotice] = useState<string>();
  const [people, setPeopleState] = useState<Participant[]>(restored?.people ?? []);
  const [criteria, setCriteria] = useState<CriteriaField[]>(restored?.criteria ?? []);
  const [activeScenario, setActiveScenarioState] = useState<ScenarioId>(restoredScenario);
  const [configs, setConfigs] = useState<ScenarioConfigs>(() => restored?.configs ?? createDefaultScenarioConfigs([], 0));
  const [constraintsByScenario, setConstraintsByScenario] = useState<Record<ScenarioId, PairConstraint[]>>(
    restored?.constraintsByScenario ?? emptyScenarioConstraints(),
  );
  const [participantRevision, setParticipantRevision] = useState(restored?.participantRevision ?? 0);
  const [result, setResult] = useState<{ run: AnyScenarioRun | null; stale: boolean }>({ run: null, stale: false });
  const [undoNotice, setUndoNotice] = useState<UndoNotice | null>(null);
  const [restoreNotice, setRestoreNotice] = useState<string | undefined>(() =>
    restored && restored.people.length > 0
      ? `Welcome back — restored your last group (${restored.people.length} ${restored.people.length === 1 ? "person" : "people"}).`
      : undefined,
  );

  // Write-through persistence: saved state exists only while there is content
  // worth restoring; an empty group wipes the key (first visit, Clear group).
  useEffect(() => {
    const hasContent = people.length > 0 || criteria.length > 0 || fileName !== "" || Object.values(constraintsByScenario).some((rules) => rules.length > 0);
    if (!hasContent) {
      clearPersistedGroup();
      return;
    }
    savePersistedGroup({
      people,
      criteria,
      configs,
      constraintsByScenario,
      activeScenario,
      fileName,
      exampleId,
      participantRevision,
    });
  }, [people, criteria, configs, constraintsByScenario, activeScenario, fileName, exampleId, participantRevision]);

  // Undo offers expire on their own; a new replacement supersedes the previous one.
  useEffect(() => {
    if (!undoNotice) return;
    const timer = setTimeout(() => setUndoNotice(null), 10_000);
    return () => clearTimeout(timer);
  }, [undoNotice]);

  const constraints = constraintsByScenario[activeScenario];
  const run = result.run;
  const runStale = result.stale && run !== null;
  const teams = run?.kind === "team-balancing" ? run.result.teams : [];
  const quality = run?.kind === "team-balancing" ? run.result.quality : null;

  /**
   * Input edits keep the current result visible but stamped stale; only changes
   * that make the result meaningless (recipe switch, Clear group) discard it.
   */
  function invalidate(options: { discardResult?: boolean } = {}) {
    setResult((current) => (options.discardResult || !current.run ? { run: null, stale: false } : { run: current.run, stale: true }));
    setError(null);
  }

  function setActiveScenario(next: ScenarioId) {
    setActiveScenarioState(next);
    invalidate({ discardResult: true });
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

  /** Adds participants by name; returns how many were added and which names were skipped as duplicates. */
  function addPeople(names: string[]): { added: number; skipped: string[] } {
    const seen = new Set(people.map((person) => normalizeCriterionValue(person.displayName)));
    const skipped: string[] = [];
    const fresh: Participant[] = [];
    for (const raw of names) {
      const displayName = raw.trim();
      if (!displayName) continue;
      const canonical = normalizeCriterionValue(displayName);
      if (seen.has(canonical)) {
        skipped.push(displayName);
        continue;
      }
      seen.add(canonical);
      fresh.push({ id: crypto.randomUUID(), displayName, criteria: Object.fromEntries(criteria.map((criterion) => [criterion.key, ""])) });
    }
    if (fresh.length > 0) setPeople([...people, ...fresh]);
    return { added: fresh.length, skipped };
  }

  /** Adds a column; every participant gets an empty value and balancing scenarios select it by default. */
  function addCriterion(label: string) {
    const trimmed = label.trim();
    if (!trimmed) return;
    const key = criterionKey(trimmed, criteria);
    setCriteria((current) => [...current, { key, label: trimmed, values: [] }]);
    setPeople(people.map((person) => ({ ...person, criteria: { ...person.criteria, [key]: "" } })));
    setConfigs((current) => ({
      ...current,
      "team-balancing": { ...current["team-balancing"], balanceCriteria: [...current["team-balancing"].balanceCriteria, key] },
      "seating-plan": { ...current["seating-plan"], balanceCriteria: [...current["seating-plan"].balanceCriteria, key] },
    }));
    invalidate();
  }

  /** Removes a column and prunes its values from participants and scenario configs. */
  function removeCriterion(key: string) {
    setCriteria((current) => current.filter((criterion) => criterion.key !== key));
    setPeople(
      people.map((person) => {
        const nextCriteria = { ...person.criteria };
        delete nextCriteria[key];
        return { ...person, criteria: nextCriteria };
      }),
    );
    setConfigs((current) => ({
      ...current,
      "team-balancing": { ...current["team-balancing"], balanceCriteria: current["team-balancing"].balanceCriteria.filter((k) => k !== key) },
      "seating-plan": { ...current["seating-plan"], balanceCriteria: current["seating-plan"].balanceCriteria.filter((k) => k !== key) },
    }));
    invalidate();
  }

  function clearGroup() {
    setPeopleState([]);
    setCriteria([]);
    setConfigs(createDefaultScenarioConfigs([], 0));
    setConstraintsByScenario(emptyScenarioConstraints());
    setParticipantRevision((revision) => revision + 1);
    setResult({ run: null, stale: false });
    setFileName("");
    setExampleId("custom");
    setError(null);
    setPendingMapping(undefined);
    setImportNotice(undefined);
    setRestoreNotice(undefined);
    setUndoNotice(null);
    clearPersistedGroup();
  }

  function dismissRestoreNotice() {
    setRestoreNotice(undefined);
  }

  /** Captures the current group so a replacing import can be undone. */
  function offerUndo(message: string) {
    if (people.length === 0 && criteria.length === 0) {
      setUndoNotice(null);
      return;
    }
    setUndoNotice({
      message,
      snapshot: {
        people,
        criteria,
        configs,
        constraintsByScenario,
        participantRevision,
        fileName,
        exampleId,
        run,
        runStale,
      },
    });
  }

  function undoReplace() {
    if (!undoNotice) return;
    const { snapshot } = undoNotice;
    setPeopleState(snapshot.people);
    setCriteria(snapshot.criteria);
    setConfigs(snapshot.configs);
    setConstraintsByScenario(snapshot.constraintsByScenario);
    setParticipantRevision(snapshot.participantRevision);
    setFileName(snapshot.fileName);
    setExampleId(snapshot.exampleId);
    setResult({ run: snapshot.run, stale: snapshot.runStale });
    setError(null);
    setPendingMapping(undefined);
    setImportNotice(undefined);
    setUndoNotice(null);
  }

  function dismissUndo() {
    setUndoNotice(null);
  }

  function handleLoadExample(id: ExampleDatasetId) {
    const parsed = id === "got" ? GOT_PARSED : DEFAULT_PARSED;
    const label = exampleDatasetOptions.find((option) => option.id === id)?.label ?? id;
    offerUndo(`Replaced your group with the “${label}” example.`);
    setPeopleState(parsed.people);
    setCriteria(parsed.criteria);
    setConfigs(createDefaultScenarioConfigs(parsed.criteria, parsed.people.length));
    setConstraintsByScenario(id === "got" ? createGotScenarioConstraints(parsed.people) : emptyScenarioConstraints());
    setParticipantRevision((revision) => revision + 1);
    invalidate();
    setFileName(id === "got" ? "got-characters.csv" : DEFAULT_FILE_NAME);
    setExampleId(id);
    setPendingMapping(undefined);
    setImportNotice(undefined);
    setRestoreNotice(undefined);
  }

  function handleLoad(text: string, name: string, nameColumn?: string) {
    setImportNotice(undefined);
    setRestoreNotice(undefined);
    try {
      const parsed = parseCSV(text, nameColumn ? { nameColumn } : undefined);
      offerUndo(`Replaced your group with “${name}”.`);
      setPeopleState(parsed.people);
      setCriteria(parsed.criteria);
      setConfigs(createDefaultScenarioConfigs(parsed.criteria, parsed.people.length));
      setConstraintsByScenario(emptyScenarioConstraints());
      setParticipantRevision((revision) => revision + 1);
      invalidate();
      setFileName(name);
      setExampleId("custom");
      setPendingMapping(undefined);
      if (parsed.nameFallbacks > 0) {
        setImportNotice(
          `${parsed.nameFallbacks} ${parsed.nameFallbacks === 1 ? "row had" : "rows had"} no name value and ${parsed.nameFallbacks === 1 ? "was" : "were"} labeled with a fallback name ("Person N"). Check the name column in your file.`,
        );
      }
    } catch (cause) {
      if (cause instanceof MissingNameColumnError) {
        setPendingMapping({ text, fileName: name, headers: cause.headers });
        setError(null);
        return;
      }
      setPendingMapping(undefined);
      setError({ source: "csv", messages: [cause instanceof Error ? cause.message : "Failed to parse CSV. Check the file and try again."] });
    }
  }

  /** Completes a pending import using the user's chosen name column. */
  function resolveMapping(header: string) {
    if (!pendingMapping) return;
    handleLoad(pendingMapping.text, pendingMapping.fileName, header);
  }

  function cancelMapping() {
    setPendingMapping(undefined);
  }

  function handleScramble(seed = createRandomSeed()) {
    const errors = validateScenario(activeScenario, people, criteria, configs, constraints);
    if (errors.length > 0) {
      invalidate();
      setError({ source: "validation", messages: errors });
      return false;
    }
    try {
      setResult({
        run: generateScenario(activeScenario, people, criteria, configs, constraints, seed, participantRevision),
        stale: false,
      });
      setError(null);
      return true;
    } catch (cause) {
      invalidate();
      setError({
        source: "solver",
        messages: [cause instanceof Error ? cause.message : "The scenario could not be generated. Relax the settings or pair rules and try again."],
      });
      return false;
    }
  }

  function updateTeams(
    update: (
      teams: Extract<AnyScenarioRun, { kind: "team-balancing" }>["result"]["teams"],
    ) => Extract<AnyScenarioRun, { kind: "team-balancing" }>["result"]["teams"],
  ) {
    setResult((current) => {
      if (current.run?.kind !== "team-balancing") return current;
      const updatedTeams = withMetrics(update(current.run.result.teams), criteria, current.run.config.balanceCriteria);
      const errors = validateGroupingConstraints(
        current.run.constraints,
        updatedTeams.map((team) => team.members),
      );
      if (errors.length > 0) {
        setError({ source: "move", messages: errors });
        return current;
      }
      setError(null);
      return {
        run: {
          ...current.run,
          result: {
            teams: updatedTeams,
            quality: computeQuality(updatedTeams, current.run.config.balanceCriteria, criteria),
          },
        },
        stale: current.stale,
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
    error,
    people,
    setPeople,
    addPeople,
    addCriterion,
    removeCriterion,
    clearGroup,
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
    runStale,
    undoNotice,
    undoReplace,
    dismissUndo,
    handleLoad,
    handleLoadExample,
    pendingMapping,
    resolveMapping,
    cancelMapping,
    importNotice,
    restoreNotice,
    dismissRestoreNotice,
    handleScramble,
    handleRename,
    handleCycleEmoji,
    handleMoveMember,
    scenarioLabel: scenarioRegistry[activeScenario].label,
  };
}
