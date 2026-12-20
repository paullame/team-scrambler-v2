import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.tsx";

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

afterEach(() => vi.unstubAllGlobals());

const panel = (id: string) => document.getElementById(id)!;

describe("App workflow", () => {
  it("switches recipes with native radio controls", async () => {
    render(<App />);
    const secretSanta = screen.getByRole("radio", { name: /Secret Santa/i });
    await userEvent.click(secretSanta);
    expect(secretSanta).toBeChecked();
    expect(screen.getByRole("heading", { name: "Secret Santa" })).toBeInTheDocument();
    expect(screen.getByText(/Allow mutual pairs/i)).toBeInTheDocument();
  });

  it("generates results and stamps them stale after a participant edit", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Office basics" }));
    await userEvent.click(screen.getByRole("button", { name: "Stir & scramble" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Balanced Teams" })).toHaveFocus());
    expect(screen.getByText("4 teams", { exact: true })).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole("button", { name: "Edit row" })[0]);
    const name = screen.getByRole("textbox", { name: /Name for/i });
    await userEvent.clear(name);
    await userEvent.type(name, "Updated Participant");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    // The result stays visible but stamped stale, and exports pause until the next stir.
    expect(screen.getByText(/Inputs changed — stir again/)).toBeInTheDocument();
    expect(screen.getByText("4 teams", { exact: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Export CSV" })).toBeDisabled();
  });

  it("loads the GoT example and generates with its curated gift rules", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Game of Thrones" }));
    expect(screen.getByText("21 people · 4 columns")).toBeInTheDocument();
    const rules = await screen.findByRole("list", { name: "Current pair rules" });
    expect(within(rules).getAllByRole("listitem")).toHaveLength(7);

    await userEvent.click(screen.getByRole("radio", { name: /Secret Santa/i }));
    await userEvent.click(screen.getByRole("button", { name: "Stir & scramble" }));
    expect(await screen.findByText("Gift circles")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Secret Santa" })).toHaveFocus();
    expect(screen.getByText(/Jon Snow gives to Samwell Tarly/)).toBeInTheDocument();
  });

  it("clears the active recipe rules without changing the dataset", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Game of Thrones" }));
    const rules = await screen.findByRole("list", { name: "Current pair rules" });
    expect(within(rules).getAllByRole("listitem")).toHaveLength(7);

    await userEvent.click(screen.getByRole("button", { name: "Clear all pair rules" }));
    expect(screen.queryByRole("list", { name: "Current pair rules" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Relationship rules/ })).toHaveTextContent("0");
    expect(screen.getByText("21 people · 4 columns")).toBeInTheDocument();
  });

  it("shows a rejected move error next to the results and focuses it", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Office basics" }));
    await userEvent.click(screen.getByRole("button", { name: /^Relationship rules/ }));

    const firstSelect = screen.getByLabelText("First person for pair rule") as HTMLSelectElement;
    const secondSelect = screen.getByLabelText("Second person for pair rule") as HTMLSelectElement;
    const firstName = firstSelect.options[1].textContent!;
    const secondName = secondSelect.options[2].textContent!;
    await userEvent.selectOptions(firstSelect, firstSelect.options[1].value);
    await userEvent.selectOptions(secondSelect, secondSelect.options[2].value);
    await userEvent.click(screen.getByRole("button", { name: "Add rule" }));

    await userEvent.click(screen.getByRole("button", { name: "Stir & scramble" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Balanced Teams" })).toHaveFocus());

    const moveFirst = screen.getByLabelText(`Move ${firstName} to another team`) as HTMLSelectElement;
    const moveSecond = screen.getByLabelText(`Move ${secondName} to another team`) as HTMLSelectElement;
    const firstOptions = [...moveFirst.options].map((option) => option.value).filter(Boolean);
    const secondOptions = [...moveSecond.options].map((option) => option.value).filter(Boolean);
    const secondTeamId = firstOptions.find((id) => !secondOptions.includes(id))!;

    await userEvent.selectOptions(moveFirst, secondTeamId);

    const results = screen.getByRole("region", { name: "Balanced Teams" });
    const alert = await within(results).findByRole("alert");
    expect(alert).toHaveTextContent(`${firstName} and ${secondName} must be in different groups`);
    expect(alert).toHaveFocus();
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it("offers type, paste, and CSV import as equal entry methods", async () => {
    render(<App />);
    const type = screen.getByRole("radio", { name: "Type" });
    const paste = screen.getByRole("radio", { name: "Paste" });
    const importCsv = screen.getByRole("radio", { name: "Import CSV" });
    expect(type).toBeChecked();

    expect(panel("entry-panel-type").hidden).toBe(false);
    expect(panel("entry-panel-paste").hidden).toBe(true);
    expect(panel("entry-panel-import").hidden).toBe(true);

    await userEvent.click(paste);
    expect(paste).toBeChecked();
    expect(panel("entry-panel-paste").hidden).toBe(false);
    expect(panel("entry-panel-type").hidden).toBe(true);

    await userEvent.click(importCsv);
    expect(importCsv).toBeChecked();
    expect(panel("entry-panel-import").hidden).toBe(false);
    expect(panel("entry-panel-paste").hidden).toBe(true);
  });

  it("badges the rules disclosure with the active recipe name", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Office basics" }));
    const rules = screen.getByRole("button", { name: /^Relationship rules/ });
    expect(rules).toHaveTextContent("Balanced Teams");

    await userEvent.click(screen.getByRole("radio", { name: /Secret Santa/i }));
    expect(rules).toHaveTextContent("Secret Santa");
  });

  it("lists every validation error in the banner", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Office basics" }));
    await userEvent.click(screen.getByRole("button", { name: /^Relationship rules/ }));

    const firstSelect = screen.getByLabelText("First person for pair rule") as HTMLSelectElement;
    const secondSelect = screen.getByLabelText("Second person for pair rule") as HTMLSelectElement;
    const kindSelect = screen.getByLabelText("Pair rule kind") as HTMLSelectElement;
    const firstId = firstSelect.options[1].value;
    const secondId = secondSelect.options[2].value;

    const addRule = async (kind: string) => {
      await userEvent.selectOptions(firstSelect, firstId);
      await userEvent.selectOptions(secondSelect, secondId);
      await userEvent.selectOptions(kindSelect, kind);
      await userEvent.click(screen.getByRole("button", { name: "Add rule" }));
    };
    await addRule("apart");
    await addRule("apart"); // duplicate of the first rule
    await addRule("together"); // contradicts the apart rules

    await userEvent.click(screen.getByRole("button", { name: "Stir & scramble" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This recipe needs another look.");
    expect(within(alert).getAllByRole("listitem")).toHaveLength(2);
    expect(alert).toHaveTextContent("Duplicate pair rules are not allowed.");
    expect(alert).toHaveTextContent("The same pair cannot be required together and apart.");
  });

  it("offers undo when an example replaces the current group", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Office basics" }));
    await userEvent.click(screen.getByRole("button", { name: "Game of Thrones" }));

    const toast = await screen.findByRole("status");
    expect(toast).toHaveTextContent("Replaced your group with the “Game of Thrones” example.");
    await userEvent.click(within(toast).getByRole("button", { name: "Undo" }));

    expect(screen.getByText("20 people · 3 columns")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
