import { useEffect, useMemo, useRef, useState } from "react";
import { ChefHat, CookingPot, Download, Image, Moon, Sun, TriangleAlert, Users, Utensils, X } from "lucide-react";
import { CriteriaManager } from "./components/CriteriaManager.tsx";
import { ExampleDatasetPicker } from "./components/ExampleDatasetPicker.tsx";
import { GroupEntryMethods } from "./components/GroupEntryMethods.tsx";
import { MarkerSwipe } from "./components/MarkerSwipe.tsx";
import { PairConstraintEditor } from "./components/PairConstraintEditor.tsx";
import { PeopleTable } from "./components/PeopleTable.tsx";
import { PrepDisclosure } from "./components/PrepDisclosure.tsx";
import { ScenarioPicker } from "./components/ScenarioPicker.tsx";
import { ScenarioResults } from "./components/ScenarioResults.tsx";
import { ScenarioSettings } from "./components/ScenarioSettings.tsx";
import { StirringTokens, STIR_DURATION_MS } from "./components/StirringTokens.tsx";
import { UndoToast } from "./components/UndoToast.tsx";
import { useAppState } from "./hooks/useAppState.ts";
import type { ErrorSource, ScramblerError } from "./hooks/useAppState.ts";
import { useExport } from "./hooks/useExport.ts";
import { useReducedMotion } from "./hooks/useReducedMotion.ts";
import { useStirring } from "./hooks/useStirring.ts";
import { useTheme } from "./hooks/useTheme.ts";
import { scenarioClusterCount, scenarioClusterNoun, scenarioRunSummary, scenarioSemantics } from "./scenarios/index.ts";

const errorHeadings: Record<ErrorSource | "stir", string> = {
  csv: "This file needs another look.",
  validation: "This recipe needs another look.",
  solver: "This recipe could not be stirred.",
  move: "That move breaks a hard rule.",
  stir: "This recipe needs another look.",
};

function App() {
  const {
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
    constraints,
    setConstraints,
    run,
    runStale,
    undoNotice,
    undoReplace,
    dismissUndo,
    scenarioLabel,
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
  } = useAppState();

  const gridRef = useRef<HTMLDivElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const servingCounterRef = useRef<HTMLElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const wasStirringRef = useRef(false);
  const { exportCsv, exportPng, isExportingPng, exportError } = useExport(run, criteria, gridRef);
  const { isDark, toggleTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { isStirring, stir, error: stirError } = useStirring({ onScramble: handleScramble, reducedMotion, minimumDuration: STIR_DURATION_MS });
  const activeError: ScramblerError | { source: "stir"; messages: string[] } | null = useMemo(
    () => (stirError ? { source: "stir", messages: [stirError] } : error),
    [stirError, error],
  );
  const showError = Boolean(activeError) && !isStirring && !pendingMapping;
  // Move rejections surface next to the teams the user is editing, not in the prep column.
  const errorInResults = showError && activeError?.source === "move";
  const [mappingChoice, setMappingChoice] = useState("");

  useEffect(() => {
    if (pendingMapping) setMappingChoice(pendingMapping.headers[0] ?? "");
  }, [pendingMapping]);

  useEffect(() => {
    if (wasStirringRef.current && !isStirring) {
      if (activeError) errorRef.current?.focus();
      else if (run) resultsHeadingRef.current?.focus();
    }
    wasStirringRef.current = isStirring;
  }, [activeError, isStirring, run]);

  // The stir is the show — bring the pot on screen when it starts, unless it is
  // already fully visible, so the animation never plays off-screen.
  useEffect(() => {
    if (!isStirring) return;
    const el = servingCounterRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top >= 0 && rect.bottom <= window.innerHeight) return;
    el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
  }, [isStirring, reducedMotion]);

  useEffect(() => {
    if (errorInResults) errorRef.current?.focus();
  }, [errorInResults, activeError]);

  const errorBanner =
    showError && activeError ? (
      <div ref={errorRef} className="kitchen-error" role="alert" tabIndex={-1}>
        <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
        <div>
          <strong>{errorHeadings[activeError.source]}</strong>
          {activeError.messages.length === 1 ? (
            <p>{activeError.messages[0]}</p>
          ) : (
            <ul className="kitchen-error__list">
              {activeError.messages.map((message) => (
                <li key={message}>{message}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    ) : null;

  return (
    <div className="app-shell" dir="auto">
      <a className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:btn btn-primary" href="#main-content">
        Skip to main content
      </a>
      <header className="app-header">
        <div className="app-header__inner">
          <div className="brand">
            <img className="brand__egg" src="/android-icon-192x192.png" alt="" width="52" height="52" />
            <div>
              <h1>Team Scrambler</h1>
              <p>Good people, well mixed.</p>
            </div>
          </div>
          <div className="app-header__actions">
            <span className="dataset-summary">
              <MarkerSwipe>
                {people.length} {people.length === 1 ? "person" : "people"} · {criteria.length} {criteria.length === 1 ? "column" : "columns"}
              </MarkerSwipe>
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm theme-toggle"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
            >
              {isDark ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="kitchen-main" tabIndex={-1}>
        <div className="workspace">
          <div className="prep-station" aria-busy={isStirring} inert={isStirring}>
            <section className="prep-section" aria-labelledby="group-heading">
              {restoreNotice && (
                <div className="restore-notice" role="status">
                  <span>{restoreNotice}</span>
                  <button type="button" className="restore-notice__dismiss" aria-label="Dismiss restore notice" onClick={dismissRestoreNotice}>
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}
              <div className="workspace-heading">
                <span className="workspace-heading__icon" aria-hidden="true">
                  <Users className="size-5" />
                </span>
                <div>
                  <h2 id="group-heading">Your group</h2>
                  <p>{fileName || "Entered by hand"}</p>
                </div>
              </div>

              <GroupEntryMethods onAdd={addPeople} onLoadCsv={handleLoad} disabled={isStirring} />
              <CriteriaManager criteria={criteria} onAdd={addCriterion} onRemove={removeCriterion} disabled={isStirring} />
              <PeopleTable people={people} criteria={criteria} onChange={setPeople} />

              <PrepDisclosure
                key={exampleId}
                title="Relationship rules"
                count={constraints.length}
                badge={scenarioLabel}
                defaultOpen={exampleId === "got" && constraints.length > 0}
              >
                <PairConstraintEditor people={people} constraints={constraints} semantics={scenarioSemantics[activeScenario]} onChange={setConstraints} />
                <p className="field-description pair-rules__scope">These hard rules apply only to {scenarioLabel}. Each recipe keeps its own rules.</p>
              </PrepDisclosure>

              <div className="group-secondary">
                <span className="group-secondary__label">Examples</span>
                <ExampleDatasetPicker value={exampleId} onChange={handleLoadExample} disabled={isStirring} />
                {(people.length > 0 || criteria.length > 0) && (
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost text-error"
                    disabled={isStirring}
                    onClick={() => {
                      if (globalThis.confirm("Remove everyone and all columns?")) clearGroup();
                    }}
                  >
                    Clear group
                  </button>
                )}
              </div>

              {importNotice && (
                <p className="field-description" role="status">
                  {importNotice}
                </p>
              )}
            </section>

            <section className="prep-section prep-section--divided" aria-labelledby="recipe-heading">
              <div className="workspace-heading">
                <span className="workspace-heading__icon" aria-hidden="true">
                  <Utensils className="size-5" />
                </span>
                <div>
                  <h2 id="recipe-heading">Recipe &amp; settings</h2>
                  <p>Each recipe keeps its own settings.</p>
                </div>
              </div>

              <ScenarioPicker value={activeScenario} onChange={setActiveScenario} disabled={isStirring} />
              <ScenarioSettings scenarioId={activeScenario} configs={configs} criteria={criteria} peopleCount={people.length} onChange={setScenarioConfig} />
            </section>

            {pendingMapping && !isStirring && (
              <div className="mapping-panel" role="group" aria-labelledby="mapping-heading">
                <strong id="mapping-heading">No name column found in {pendingMapping.fileName}.</strong>
                <p>Which column holds people's names? Pick one and import again.</p>
                <div className="mapping-panel__controls">
                  <label className="sr-only" htmlFor="mapping-column">
                    Name column
                  </label>
                  <select
                    id="mapping-column"
                    className="select select-bordered select-sm"
                    value={mappingChoice}
                    onChange={(event) => setMappingChoice(event.target.value)}
                  >
                    {pendingMapping.headers.map((header) => (
                      <option key={header} value={header}>
                        {header}
                      </option>
                    ))}
                  </select>
                  <button type="button" className="btn btn-sm btn-primary" disabled={!mappingChoice} onClick={() => resolveMapping(mappingChoice)}>
                    Import with this column
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={cancelMapping}>
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {!errorInResults && errorBanner}

            <div className="scramble-dock">
              <button type="button" className="scramble-button" onClick={stir} disabled={people.length === 0 || isStirring} aria-describedby="scramble-help">
                <CookingPot className="size-5" aria-hidden="true" />
                {isStirring ? "Stirring…" : "Stir & scramble"}
              </button>
              <p id="scramble-help">
                {people.length} {people.length === 1 ? "person" : "people"} · {constraints.length} hard {constraints.length === 1 ? "rule" : "rules"} for{" "}
                {scenarioLabel}
              </p>
            </div>
          </div>

          <section className="serving-counter" aria-labelledby="results-heading" aria-busy={isStirring} ref={servingCounterRef}>
            <div className="workspace-heading serving-counter__heading">
              <span className="workspace-heading__icon" aria-hidden="true">
                <ChefHat className="size-5" />
              </span>
              <div>
                <h2 id="results-heading" ref={resultsHeadingRef} tabIndex={-1}>
                  {scenarioLabel}
                </h2>
                <p className={run ? "result-ticket" : undefined}>
                  {run
                    ? `${people.length} ${people.length === 1 ? "person" : "people"} · ${constraints.length} ${constraints.length === 1 ? "rule" : "rules"} · ${scenarioRunSummary(run)}`
                    : "Your result will be served here."}
                </p>
              </div>
              <div className="export-actions" role="group" aria-label="Export result">
                <button type="button" className="btn btn-outline btn-sm gap-2" onClick={exportCsv} disabled={!run || isStirring || runStale}>
                  <Download className="size-4" aria-hidden="true" /> Export CSV
                </button>
                <button type="button" className="btn btn-outline btn-sm gap-2" onClick={exportPng} disabled={!run || isStirring || isExportingPng || runStale}>
                  <Image className="size-4" aria-hidden="true" />
                  {isExportingPng ? "Rendering…" : "Export PNG"}
                </button>
              </div>
            </div>

            {errorInResults && errorBanner}

            {exportError && (
              <p className="kitchen-error" role="alert">
                {exportError}
              </p>
            )}

            {run && runStale && !isStirring && (
              <p className="stale-stamp" role="status">
                Inputs changed — stir again to update this result. Exports are paused until then.
              </p>
            )}

            <div className="serving-counter__content">
              {isStirring ? (
                <StirringTokens
                  reducedMotion={reducedMotion}
                  names={people.map((person) => person.displayName)}
                  clusterCount={scenarioClusterCount(activeScenario, configs, people.length)}
                  clusterNoun={scenarioClusterNoun(activeScenario)}
                />
              ) : run ? (
                <div ref={gridRef} className="result-export-root">
                  <ScenarioResults run={run} onRename={handleRename} onMoveMember={handleMoveMember} onCycleEmoji={handleCycleEmoji} />
                </div>
              ) : (
                <div className="empty-serving">
                  <CookingPot className="size-12" strokeWidth={1.4} aria-hidden="true" />
                  <h3>Nothing plated yet</h3>
                  <p>
                    {people.length === 0
                      ? "Your group is empty — add people above or import a CSV to get started."
                      : "No results yet. Select Stir & scramble when your prep is ready."}
                  </p>
                </div>
              )}
            </div>
            <p className="sr-only" aria-live="polite">
              {!isStirring && run ? `${scenarioRunSummary(run)} generated for ${scenarioLabel}.` : ""}
            </p>
          </section>
        </div>
      </main>

      {undoNotice && <UndoToast message={undoNotice.message} onUndo={undoReplace} onDismiss={dismissUndo} />}

      <footer className="app-footer">Free, private, and mixed entirely in your browser.</footer>
    </div>
  );
}

export default App;
