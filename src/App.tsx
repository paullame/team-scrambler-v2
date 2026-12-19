import { useEffect, useRef } from "react";
import { ChefHat, CookingPot, Download, Image, Moon, Sun, TriangleAlert, Utensils } from "lucide-react";
import { CsvDropZone } from "./components/CsvDropZone.tsx";
import { ExampleDatasetPicker } from "./components/ExampleDatasetPicker.tsx";
import { PairConstraintEditor } from "./components/PairConstraintEditor.tsx";
import { PeopleTable } from "./components/PeopleTable.tsx";
import { PrepDisclosure } from "./components/PrepDisclosure.tsx";
import { ScenarioPicker } from "./components/ScenarioPicker.tsx";
import { ScenarioResults } from "./components/ScenarioResults.tsx";
import { ScenarioSettings } from "./components/ScenarioSettings.tsx";
import { StirringPot } from "./components/StirringPot.tsx";
import { useAppState } from "./hooks/useAppState.ts";
import { useExport } from "./hooks/useExport.ts";
import { useReducedMotion } from "./hooks/useReducedMotion.ts";
import { useStirring } from "./hooks/useStirring.ts";
import { useTheme } from "./hooks/useTheme.ts";
import { scenarioRunSummary, scenarioSemantics } from "./scenarios/index.ts";

function App() {
  const {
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
    constraints,
    setConstraints,
    run,
    scenarioLabel,
    handleLoad,
    handleLoadExample,
    handleScramble,
    handleRename,
    handleCycleEmoji,
    handleMoveMember,
  } = useAppState();

  const gridRef = useRef<HTMLDivElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const wasStirringRef = useRef(false);
  const { exportCsv, exportPng, isExportingPng, exportError } = useExport(run, criteria, gridRef);
  const { isDark, toggleTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const { isStirring, stir, error: stirError } = useStirring({ onScramble: handleScramble, reducedMotion });
  const errorMessage = stirError ?? parseError;

  useEffect(() => {
    if (wasStirringRef.current && !isStirring) {
      if (errorMessage) errorRef.current?.focus();
      else if (run) resultsHeadingRef.current?.focus();
    }
    wasStirringRef.current = isStirring;
  }, [errorMessage, isStirring, run]);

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
              {people.length} people · {criteria.length} criteria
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
        <ScenarioPicker value={activeScenario} onChange={setActiveScenario} disabled={isStirring} />

        <div className="workspace">
          <section className="prep-station" aria-labelledby="prep-heading" aria-busy={isStirring} inert={isStirring}>
            <div className="workspace-heading">
              <span className="workspace-heading__icon" aria-hidden="true">
                <Utensils className="size-5" />
              </span>
              <div>
                <h2 id="prep-heading">Prep station</h2>
                <p>{fileName}</p>
              </div>
            </div>

            <ExampleDatasetPicker value={exampleId} fileName={fileName} onChange={handleLoadExample} disabled={isStirring} />
            <CsvDropZone compact onLoad={handleLoad} fileName={fileName} />
            <ScenarioSettings scenarioId={activeScenario} configs={configs} criteria={criteria} peopleCount={people.length} onChange={setScenarioConfig} />

            <PrepDisclosure title="People" count={people.length}>
              <PeopleTable people={people} criteria={criteria} onChange={setPeople} />
            </PrepDisclosure>
            <PrepDisclosure key={exampleId} title="Relationship rules" count={constraints.length} defaultOpen={exampleId === "got" && constraints.length > 0}>
              <PairConstraintEditor people={people} constraints={constraints} semantics={scenarioSemantics[activeScenario]} onChange={setConstraints} />
              <p className="field-description pair-rules__scope">These hard rules apply only to {scenarioLabel}. Each recipe keeps its own rules.</p>
            </PrepDisclosure>

            {errorMessage && !isStirring && (
              <div ref={errorRef} className="kitchen-error" role="alert" tabIndex={-1}>
                <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
                <div>
                  <strong>This recipe needs another look.</strong>
                  <p>{errorMessage}</p>
                </div>
              </div>
            )}

            <div className="scramble-dock">
              <button type="button" className="scramble-button" onClick={stir} disabled={people.length === 0 || isStirring} aria-describedby="scramble-help">
                <CookingPot className="size-5" aria-hidden="true" />
                {isStirring ? "Stirring…" : "Stir & scramble"}
              </button>
              <p id="scramble-help">
                {people.length} people · {constraints.length} hard {constraints.length === 1 ? "rule" : "rules"} for {scenarioLabel}
              </p>
            </div>
          </section>

          <section className="serving-counter" aria-labelledby="results-heading" aria-busy={isStirring}>
            <div className="workspace-heading serving-counter__heading">
              <span className="workspace-heading__icon" aria-hidden="true">
                <ChefHat className="size-5" />
              </span>
              <div>
                <h2 id="results-heading" ref={resultsHeadingRef} tabIndex={-1}>
                  {scenarioLabel}
                </h2>
                <p>{run ? scenarioRunSummary(run) : "Your result will be served here."}</p>
              </div>
              <div className="export-actions" role="group" aria-label="Export result">
                <button type="button" className="btn btn-outline btn-sm gap-2" onClick={exportCsv} disabled={!run || isStirring}>
                  <Download className="size-4" aria-hidden="true" /> Export CSV
                </button>
                <button type="button" className="btn btn-outline btn-sm gap-2" onClick={exportPng} disabled={!run || isStirring || isExportingPng}>
                  <Image className="size-4" aria-hidden="true" />
                  {isExportingPng ? "Rendering…" : "Export PNG"}
                </button>
              </div>
            </div>

            {exportError && (
              <p className="kitchen-error" role="alert">
                {exportError}
              </p>
            )}

            <div className="serving-counter__content">
              {isStirring ? (
                <StirringPot reducedMotion={reducedMotion} />
              ) : run ? (
                <div ref={gridRef} className="result-export-root">
                  <ScenarioResults run={run} onRename={handleRename} onMoveMember={handleMoveMember} onCycleEmoji={handleCycleEmoji} />
                </div>
              ) : (
                <div className="empty-serving">
                  <CookingPot className="size-12" strokeWidth={1.4} aria-hidden="true" />
                  <h3>Nothing plated yet</h3>
                  <p>No results yet. Select Stir & scramble when your prep is ready.</p>
                </div>
              )}
            </div>
            <p className="sr-only" aria-live="polite">
              {!isStirring && run ? `${scenarioRunSummary(run)} generated for ${scenarioLabel}.` : ""}
            </p>
          </section>
        </div>
      </main>

      <footer className="app-footer">Free, private, and mixed entirely in your browser.</footer>
    </div>
  );
}

export default App;
