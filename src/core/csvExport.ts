import type { AnyScenarioRun } from "../scenarios/index.ts";
import type { Team } from "../scenarios/team-balancing/types.ts";
import type { CriteriaField, Participant } from "../types.ts";

function escapeCsvCell(value: string): string {
  const spreadsheetSafe = /^[\t\r ]*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${spreadsheetSafe.replace(/"/g, '""')}"`;
}

function serialize(headers: string[], rows: string[][]): string {
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

function criteriaValues(person: Participant, criteria: CriteriaField[]): string[] {
  return criteria.map((criterion) => person.criteria[criterion.key] ?? "");
}

export function createTeamsCsv(teams: Team[], criteria: CriteriaField[]): string {
  const headers = ["name", ...criteria.map((criterion) => criterion.key), "team"];
  const rows = teams.flatMap((team) => team.members.map((member) => [member.displayName, ...criteriaValues(member, criteria), team.name]));
  return serialize(headers, rows);
}

export function createScenarioCsv(run: AnyScenarioRun, criteria: CriteriaField[]): string {
  const criteriaKeys = criteria.map((criterion) => criterion.key);
  switch (run.kind) {
    case "team-balancing":
      return createTeamsCsv(run.result.teams, criteria);
    case "secret-santa": {
      const cycleByPerson = new Map<string, number>();
      run.result.cycles.forEach((cycle, index) => cycle.forEach((person) => cycleByPerson.set(person.id, index + 1)));
      return serialize(
        ["name", ...criteriaKeys, "recipient", "circle"],
        run.result.assignments.map(({ giver, recipient }) => [
          giver.displayName,
          ...criteriaValues(giver, criteria),
          recipient.displayName,
          String(cycleByPerson.get(giver.id) ?? ""),
        ]),
      );
    }
    case "coffee-roulette":
      return serialize(
        ["name", ...criteriaKeys, "group"],
        run.result.groups.flatMap((group) => group.members.map((member) => [member.displayName, ...criteriaValues(member, criteria), group.name])),
      );
    case "introduction-chain":
      return serialize(
        ["name", ...criteriaKeys, "position", "introduces"],
        run.result.chain.map((person, index) => [
          person.displayName,
          ...criteriaValues(person, criteria),
          String(index + 1),
          run.result.chain[(index + 1) % run.result.chain.length].displayName,
        ]),
      );
    case "seating-plan":
      return serialize(
        ["name", ...criteriaKeys, "table"],
        run.result.tables.flatMap((table) => table.members.map((member) => [member.displayName, ...criteriaValues(member, criteria), table.name])),
      );
    case "speed-networking":
      return serialize(
        ["name", ...criteriaKeys, "round", "partner", "status"],
        run.result.rounds.flatMap((round) => {
          const pairedRows = round.pairs.flatMap(([first, second]) => [
            [first.displayName, ...criteriaValues(first, criteria), String(round.round), second.displayName, "paired"],
            [second.displayName, ...criteriaValues(second, criteria), String(round.round), first.displayName, "paired"],
          ]);
          const byeRows = round.bye ? [[round.bye.displayName, ...criteriaValues(round.bye, criteria), String(round.round), "", "bye"]] : [];
          return [...pairedRows, ...byeRows];
        }),
      );
  }
}

export function scenarioExportBaseName(run: AnyScenarioRun): string {
  return run.kind === "team-balancing" ? "teams" : run.kind;
}
