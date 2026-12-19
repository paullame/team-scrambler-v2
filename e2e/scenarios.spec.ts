import { expect, test } from "@playwright/test";

const scenarios = [
  { id: "secret-santa", label: "Secret Santa", result: "Gift assignments", file: "secret-santa.csv" },
  { id: "coffee-roulette", label: "Coffee Roulette", result: "Pair 1", file: "coffee-roulette.csv" },
  { id: "introduction-chain", label: "Introduction Chain", result: "Introduction order", file: "introduction-chain.csv" },
  { id: "seating-plan", label: "Seating Plan", result: "Table 1", file: "seating-plan.csv" },
  { id: "speed-networking", label: "Speed Networking", result: "Round 1", file: "speed-networking.csv" },
] as const;

for (const scenario of scenarios) {
  test(`${scenario.label} generates and exports a result`, async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Scenario", { exact: true }).selectOption(scenario.id);
    await page.getByRole("button", { name: "Scramble!" }).click();
    await expect(page.getByRole("heading", { name: "Scramble Results" })).toBeFocused();
    await expect(page.getByText(scenario.result, { exact: true }).first()).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export CSV" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(scenario.file);

    await page.getByRole("tab", { name: /Participants/i }).click();
    await page.getByRole("button", { name: "Edit row" }).first().click();
    await page.getByRole("textbox", { name: /Name for/i }).fill("Updated Participant");
    await page.getByRole("button", { name: "Save" }).click();
    await page.getByRole("tab", { name: /^Results/ }).click();
    await expect(page.getByText(/No results yet/i)).toBeVisible();
  });
}

test("pair rules are mode-aware and invalidate results", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Scenario", { exact: true }).selectOption("secret-santa");
  const first = page.getByLabel("First person for pair rule");
  const second = page.getByLabel("Second person for pair rule");
  const options = await first.locator("option").evaluateAll((nodes) => nodes.map((node) => (node as HTMLOptionElement).value).filter(Boolean));
  await first.selectOption(options[0]);
  await second.selectOption(options[1]);
  await page.getByLabel("Pair rule direction").selectOption("directed");
  await page.getByRole("button", { name: "Add rule" }).click();
  await expect(page.getByRole("list", { name: "Current pair rules" }).getByText(/must not gift/i)).toBeVisible();
  await page.getByRole("button", { name: "Scramble!" }).click();
  await expect(page.getByText("Gift assignments", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: /Participants/i }).click();
  await page.getByRole("button", { name: /Remove rule:/ }).click();
  await page.getByRole("tab", { name: /^Results/ }).click();
  await expect(page.getByText(/No results yet/i)).toBeVisible();
});
