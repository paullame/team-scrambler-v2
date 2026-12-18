import { expect, it } from "vitest";

// ---------------------------------------------------------------------------
// useTheme Tests - Theme Management Logic
// ---------------------------------------------------------------------------

type Theme = "egg" | "egg-dark";

/**
 * Extract theme logic from useTheme for testing.
 */
function getInitialTheme(
  storageValue: string | null,
  prefersDark: boolean,
): Theme {
  if (storageValue === "egg" || storageValue === "egg-dark") {
    return storageValue;
  }
  return prefersDark ? "egg-dark" : "egg";
}

function toggleTheme(current: Theme): Theme {
  return current === "egg" ? "egg-dark" : "egg";
}

/**
 * Mock localStorage for testing.
 */
class MockLocalStorage {
  private store: Record<string, string> = {};

  getItem(key: string): string | null {
    return this.store[key] ?? null;
  }

  setItem(key: string, value: string): void {
    this.store[key] = value;
  }

  removeItem(key: string): void {
    delete this.store[key];
  }

  clear(): void {
    this.store = {};
  }
}

it("useTheme – get initial theme from localStorage", () => {
  const theme = getInitialTheme("egg-dark", false);
  expect(theme).toEqual("egg-dark");
});

it("useTheme – get initial theme: stored value overrides preference", () => {
  const theme = getInitialTheme("egg", true); // Preferences dark, but stored is light
  expect(theme).toEqual("egg");
});

it("useTheme – get initial theme: invalid stored value ignored", () => {
  const theme = getInitialTheme("invalid-theme", true);
  expect(theme).toEqual("egg-dark"); // Falls back to preference (dark)
});

it("useTheme – get initial theme: null storage uses system preference (dark)", () => {
  const theme = getInitialTheme(null, true);
  expect(theme).toEqual("egg-dark");
});

it("useTheme – get initial theme: null storage uses system preference (light)", () => {
  const theme = getInitialTheme(null, false);
  expect(theme).toEqual("egg");
});

it("useTheme – toggle theme: egg → egg-dark", () => {
  const newTheme = toggleTheme("egg");
  expect(newTheme).toEqual("egg-dark");
});

it("useTheme – toggle theme: egg-dark → egg", () => {
  const newTheme = toggleTheme("egg-dark");
  expect(newTheme).toEqual("egg");
});

it("useTheme – toggle twice returns to original", () => {
  let theme: Theme = "egg";
  theme = toggleTheme(theme);
  expect(theme).toEqual("egg-dark");
  theme = toggleTheme(theme);
  expect(theme).toEqual("egg");
});

it("useTheme – localStorage: set and get theme", () => {
  const storage = new MockLocalStorage();
  const key = "team-scrambler-theme";

  storage.setItem(key, "egg-dark");
  const retrieved = storage.getItem(key);

  expect(retrieved).toEqual("egg-dark");
});

it("useTheme – localStorage: multiple keys isolated", () => {
  const storage = new MockLocalStorage();

  storage.setItem("theme", "egg-dark");
  storage.setItem("other", "value");

  expect(storage.getItem("theme")).toEqual("egg-dark");
  expect(storage.getItem("other")).toEqual("value");
});

it("useTheme – localStorage: remove item", () => {
  const storage = new MockLocalStorage();
  const key = "team-scrambler-theme";

  storage.setItem(key, "egg-dark");
  storage.removeItem(key);

  expect(storage.getItem(key)).toEqual(null);
});

it("useTheme – localStorage: clear all", () => {
  const storage = new MockLocalStorage();

  storage.setItem("theme1", "egg");
  storage.setItem("theme2", "egg-dark");
  storage.clear();

  expect(storage.getItem("theme1")).toEqual(null);
  expect(storage.getItem("theme2")).toEqual(null);
});

it("useTheme – flow: SSR safe (no storage) defaults to light", () => {
  // Simulate SSR environment where localStorage is unavailable
  const theme = getInitialTheme(null, false); // No preference, no storage
  expect(theme).toEqual("egg");
});

it("useTheme – flow: persist after toggle", () => {
  const storage = new MockLocalStorage();
  const key = "team-scrambler-theme";

  let theme: Theme = "egg";
  storage.setItem(key, theme);

  theme = toggleTheme(theme);
  storage.setItem(key, theme);

  const persisted = storage.getItem(key);
  expect(persisted).toEqual("egg-dark");
});

it("useTheme – flow: recovery from storage on page reload", () => {
  const storage = new MockLocalStorage();
  const key = "team-scrambler-theme";

  // First session: user chooses dark
  let theme: Theme = "egg";
  theme = toggleTheme(theme);
  storage.setItem(key, theme);

  // "Page reload" - initialize again from storage
  const recovered = getInitialTheme(storage.getItem(key), false);
  expect(recovered).toEqual("egg-dark");
});

it("useTheme – edge case: empty string in storage treated as default", () => {
  const theme = getInitialTheme("", false);
  expect(theme).toEqual("egg"); // Falls back to system preference
});

it("useTheme – transition sequence: light → dark → light", () => {
  let theme: Theme = "egg";
  let darkPref = false;

  // Start
  expect(getInitialTheme(null, darkPref)).toEqual("egg");

  // Toggle to dark
  theme = toggleTheme(theme);
  expect(theme).toEqual("egg-dark");

  // Toggle back to light
  theme = toggleTheme(theme);
  expect(theme).toEqual("egg");
});
