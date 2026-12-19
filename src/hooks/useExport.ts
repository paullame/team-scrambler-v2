import { useState } from "react";
import { toPng } from "html-to-image";
import type { CriteriaField } from "../types.ts";
import type { AnyScenarioRun } from "../scenarios/index.ts";
import { createScenarioCsv, scenarioExportBaseName } from "../core/csvExport.ts";

/** Provides scenario-aware CSV export and PNG export of the visible result container. */
export function useExport(run: AnyScenarioRun | null, criteria: CriteriaField[], gridRef: React.RefObject<HTMLDivElement | null>) {
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [exportError, setExportError] = useState<string>();

  function exportCsv() {
    if (!run) return;
    setExportError(undefined);
    const csv = createScenarioCsv(run, criteria);
    trigger(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `${scenarioExportBaseName(run)}.csv`);
  }

  async function exportPng() {
    const node = gridRef.current;
    if (!run || !node) {
      setExportError("The results are not available to export. Open Results and try again.");
      return;
    }
    setExportError(undefined);
    setIsExportingPng(true);
    try {
      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: 2,
        style: { borderRadius: "0" },
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${scenarioExportBaseName(run)}.png`;
      document.body.append(a);
      a.click();
      a.remove();
    } catch {
      setExportError("PNG export failed. Try again, or use Export CSV instead.");
    } finally {
      setIsExportingPng(false);
    }
  }

  return { exportCsv, exportPng, isExportingPng, exportError };
}

function trigger(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
