import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.tsx";

beforeEach(() => {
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

describe("App workflow", () => {
  it("switches recipes with native radio controls", async () => {
    render(<App />);
    const secretSanta = screen.getByRole("radio", { name: /Secret Santa/i });
    await userEvent.click(secretSanta);
    expect(secretSanta).toBeChecked();
    expect(screen.getByRole("heading", { name: "Secret Santa" })).toBeInTheDocument();
    expect(screen.getByText(/Allow mutual pairs/i)).toBeInTheDocument();
  });

  it("generates results and invalidates them after a participant edit", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Stir & scramble" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "Balanced Teams" })).toHaveFocus());
    expect(screen.getByText("4 teams", { exact: true })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^People/ }));
    await userEvent.click(screen.getAllByRole("button", { name: "Edit row" })[0]);
    const name = screen.getByRole("textbox", { name: /Name for/i });
    await userEvent.clear(name);
    await userEvent.type(name, "Updated Participant");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("Nothing plated yet")).toBeInTheDocument();
    expect(screen.queryByText("4 teams", { exact: true })).not.toBeInTheDocument();
  });

  it("loads the GoT example and generates with its curated gift rules", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("radio", { name: /Game of Thrones/i }));
    expect(screen.getByText("21 people · 4 criteria")).toBeInTheDocument();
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
    await userEvent.click(screen.getByRole("radio", { name: /Game of Thrones/i }));
    const rules = await screen.findByRole("list", { name: "Current pair rules" });
    expect(within(rules).getAllByRole("listitem")).toHaveLength(7);

    await userEvent.click(screen.getByRole("button", { name: "Clear all pair rules" }));
    expect(screen.queryByRole("list", { name: "Current pair rules" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Relationship rules/ })).toHaveTextContent("0");
    expect(screen.getByText("21 people · 4 criteria")).toBeInTheDocument();
  });
});
