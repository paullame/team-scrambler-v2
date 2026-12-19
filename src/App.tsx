import { useEffect, useRef, useState } from "react";
import { Download, Image, Menu, Moon, Shuffle, Sun, Trophy, Users, X } from "lucide-react";
import { useAppState } from "./hooks/useAppState.ts";
import { useExport } from "./hooks/useExport.ts";
import { useTheme } from "./hooks/useTheme.ts";
import { scenarioList, scenarioRunSummary, scenarioSemantics } from "./scenarios/index.ts";
import type { ScenarioId } from "./scenarios/index.ts";
import { CsvDropZone } from "./components/CsvDropZone.tsx";
import { PairConstraintEditor } from "./components/PairConstraintEditor.tsx";
import { PeopleTable } from "./components/PeopleTable.tsx";
import { ScenarioResults } from "./components/ScenarioResults.tsx";
import { ScenarioSettings } from "./components/ScenarioSettings.tsx";

function App() {
  const {
    fileName,
    parseError,
    people,
    setPeople,
    criteria,
    activeScenario,
    setActiveScenario,
    configs,
    setScenarioConfig,
    constraints,
    setConstraints,
    run,
    scenarioLabel,
    handleLoad,
    handleScramble,
    handleRename,
    handleCycleEmoji,
    handleMoveMember,
  } = useAppState();

  const gridRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLInputElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const participantsTabRef = useRef<HTMLButtonElement>(null);
  const resultsTabRef = useRef<HTMLButtonElement>(null);
  const focusSelectedTabRef = useRef(false);
  const { exportCsv, exportPng, isExportingPng, exportError } = useExport(run, criteria, gridRef);
  const { isDark, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<"participants" | "results">("participants");

  useEffect(() => {
    if (!focusSelectedTabRef.current) return;
    (activeTab === "participants" ? participantsTabRef : resultsTabRef).current?.focus();
    focusSelectedTabRef.current = false;
  }, [activeTab]);

  function selectTab(tab: "participants" | "results", moveFocus = false) {
    if (moveFocus && tab === activeTab) {
      (tab === "participants" ? participantsTabRef : resultsTabRef).current?.focus();
      return;
    }
    focusSelectedTabRef.current = moveFocus;
    setActiveTab(tab);
  }

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const nextTab = event.key === "ArrowLeft" || event.key === "Home" ? "participants" : "results";
    selectTab(nextTab, true);
  }

  function handleScrambleAndSwitch() {
    handleScramble();
    setActiveTab("results");
    if (drawerRef.current) drawerRef.current.checked = false;
    requestAnimationFrame(() => resultsHeadingRef.current?.focus());
  }

  return (
    <div className="drawer lg:drawer-open h-dvh" dir="auto">
      <a className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:btn btn-primary" href="#main-content">
        Skip to Main Content
      </a>
      <input ref={drawerRef} id="sidebar-drawer" type="checkbox" className="drawer-toggle" />
      <div className="drawer-content flex flex-col overflow-hidden h-dvh bg-base-200">
        <header className="shrink-0 flex items-center gap-3 px-4 py-2 bg-base-100 border-b border-base-300">
          <button
            type="button"
            className="btn btn-ghost btn-sm -ml-1 lg:hidden"
            aria-label="Open settings"
            onClick={() => {
              if (drawerRef.current) drawerRef.current.checked = true;
            }}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <h1 className="text-lg font-bold">Team Scrambler</h1>
          <div className="ms-auto flex items-center gap-1">
            <button type="button" className="btn btn-ghost btn-sm" onClick={toggleTheme} aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}>
              {isDark ? <Sun className="size-4" aria-hidden="true" /> : <Moon className="size-4" aria-hidden="true" />}
            </button>
            <div className="hidden sm:flex items-center gap-2 text-sm opacity-50 ps-1">
              <span>{people.length} people</span>
              {criteria.length > 0 && (
                <>
                  <span>—</span>
                  <span>{criteria.map((criterion) => criterion.label).join(", ")}</span>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="shrink-0 flex border-b border-base-300 bg-base-100 px-4" role="tablist" aria-label="Workspace views">
          <button
            ref={participantsTabRef}
            type="button"
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${activeTab === "participants" ? "border-primary text-primary" : "border-transparent opacity-60 hover:opacity-100"}`}
            onClick={() => selectTab("participants")}
            onKeyDown={handleTabKeyDown}
            role="tab"
            id="participants-tab"
            aria-selected={activeTab === "participants"}
            aria-controls="participants-panel"
            tabIndex={activeTab === "participants" ? 0 : -1}
          >
            <Users className="size-4" aria-hidden="true" /> Participants
            {people.length > 0 && <span className="badge badge-sm badge-ghost">{people.length}</span>}
          </button>
          <button
            ref={resultsTabRef}
            type="button"
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${activeTab === "results" ? "border-primary text-primary" : "border-transparent opacity-60 hover:opacity-100"}`}
            onClick={() => selectTab("results")}
            onKeyDown={handleTabKeyDown}
            role="tab"
            id="results-tab"
            aria-selected={activeTab === "results"}
            aria-controls="results-panel"
            tabIndex={activeTab === "results" ? 0 : -1}
          >
            <Trophy className="size-4" aria-hidden="true" /> Results
            {run && <span className="badge badge-sm badge-ghost">{scenarioRunSummary(run)}</span>}
          </button>
        </div>

        <main id="main-content" className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {activeTab === "participants" && (
            <div id="participants-panel" role="tabpanel" aria-labelledby="participants-tab" className="max-w-3xl flex flex-col gap-4">
              <PeopleTable people={people} criteria={criteria} onChange={setPeople} />
              <PairConstraintEditor people={people} constraints={constraints} semantics={scenarioSemantics[activeScenario]} onChange={setConstraints} />
              <p className="text-xs opacity-50">Pair rules apply to {scenarioLabel}. Each scenario keeps its own rules.</p>
            </div>
          )}

          {activeTab === "results" && (
            <section id="results-panel" role="tabpanel" aria-labelledby="results-tab" className="contents">
              <h2 ref={resultsHeadingRef} tabIndex={-1} className="sr-only">
                Scramble Results
              </h2>
              {!run ? (
                <div className="flex flex-col items-center justify-center flex-1 gap-3 opacity-40">
                  <Trophy className="size-12" aria-hidden="true" />
                  <p className="text-sm">No results yet — hit Scramble! to generate.</p>
                </div>
              ) : (
                <div ref={gridRef} className="flex flex-col gap-4">
                  <ScenarioResults run={run} onRename={handleRename} onMoveMember={handleMoveMember} onCycleEmoji={handleCycleEmoji} />
                </div>
              )}
              <p className="sr-only" aria-live="polite">
                {run ? `${scenarioRunSummary(run)} generated.` : ""}
              </p>
            </section>
          )}
        </main>
      </div>

      <div className="drawer-side z-20">
        <label htmlFor="sidebar-drawer" aria-label="Close settings" className="drawer-overlay" />
        <aside
          className="w-72 shrink-0 flex flex-col gap-4 p-4 overflow-y-auto overscroll-contain bg-base-100 border-e border-base-300 h-full"
          aria-label="Scrambler settings"
        >
          <button
            type="button"
            className="btn btn-ghost btn-sm self-end lg:hidden"
            aria-label="Close settings"
            onClick={() => {
              if (drawerRef.current) drawerRef.current.checked = false;
            }}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
          <CsvDropZone compact onLoad={handleLoad} error={parseError} fileName={fileName} />
          <label className="flex flex-col gap-1 text-sm font-medium">
            Scenario
            <select
              className="select select-sm select-bordered w-full"
              aria-label="Scenario"
              value={activeScenario}
              onChange={(event) => setActiveScenario(event.target.value as ScenarioId)}
            >
              {scenarioList.map((scenario) => (
                <option key={scenario.id} value={scenario.id}>
                  {scenario.label}
                </option>
              ))}
            </select>
          </label>
          <ScenarioSettings scenarioId={activeScenario} configs={configs} criteria={criteria} peopleCount={people.length} onChange={setScenarioConfig} />
          <p className="text-xs opacity-60">
            {constraints.length} pair {constraints.length === 1 ? "rule" : "rules"} for {scenarioLabel}. Edit rules in the Participants tab.
          </p>
          <button type="button" className="btn btn-primary gap-2 mt-auto" onClick={handleScrambleAndSwitch} disabled={people.length === 0}>
            <Shuffle className="size-4" aria-hidden="true" /> Scramble!
          </button>
          <div className="flex flex-col gap-2">
            <button type="button" className="btn btn-outline btn-sm gap-2" onClick={exportCsv} disabled={!run}>
              <Download className="size-4" aria-hidden="true" /> Export CSV
            </button>
            <button type="button" className="btn btn-outline btn-sm gap-2" onClick={exportPng} disabled={!run || isExportingPng}>
              <Image className="size-4" aria-hidden="true" />
              {isExportingPng ? "Rendering…" : "Export PNG"}
            </button>
          </div>
          {exportError && (
            <p className="text-xs text-error" role="alert" aria-live="polite">
              {exportError}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

export default App;
