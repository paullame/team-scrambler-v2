import { expect, test } from "@playwright/test";

const scenarios = [
  { label: "Secret Santa", result: "Gift circles", file: "secret-santa.csv" },
  { label: "Coffee Roulette", result: "Pair 1", file: "coffee-roulette.csv" },
  { label: "Introduction Chain", result: "Introduction order", file: "introduction-chain.csv" },
  { label: "Seating Plan", result: "Table 1", file: "seating-plan.csv" },
  { label: "Speed Networking", result: "Round 1", file: "speed-networking.csv" },
] as const;

for (const scenario of scenarios) {
  test(`${scenario.label} generates and exports a result`, async ({ page }) => {
    await page.goto("/");
    await page.getByText("Import CSV", { exact: true }).click();
    await page.locator('input[type="file"]').setInputFiles("data/example.csv");
    const recipe = page.getByRole("radio", { name: new RegExp(scenario.label, "i") });
    await page.getByText(scenario.label, { exact: true }).click();
    await expect(recipe).toBeChecked();
    await page.getByRole("button", { name: "Stir & scramble" }).click();
    await expect(page.getByRole("heading", { name: scenario.label, exact: true })).toBeFocused({ timeout: 4000 });
    await expect(page.getByText(scenario.result, { exact: true }).first()).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export CSV" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(scenario.file);

    await page.getByRole("button", { name: "Edit row" }).first().click();
    await page.getByRole("textbox", { name: /Name for/i }).fill("Updated Participant");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(/Inputs changed — stir again/)).toBeVisible();
  });
}

test("pair rules are mode-aware and invalidate results", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Import CSV", { exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles("data/example.csv");
  await page.getByText("Secret Santa", { exact: true }).click();
  await page.getByRole("button", { name: /^Relationship rules/ }).click();
  const first = page.getByLabel("First person for pair rule");
  const second = page.getByLabel("Second person for pair rule");
  const options = await first.locator("option").evaluateAll((nodes) => nodes.map((node) => (node as HTMLOptionElement).value).filter(Boolean));
  await first.selectOption(options[0]);
  await second.selectOption(options[1]);
  await page.getByLabel("Pair rule direction").selectOption("directed");
  await page.getByRole("button", { name: "Add rule" }).click();
  await expect(page.getByRole("list", { name: "Current pair rules" }).getByText(/must not gift/i)).toBeVisible();
  await page.getByRole("button", { name: "Stir & scramble" }).click();
  await expect(page.getByText("Gift circles", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Remove rule:/ }).click();
  await expect(page.getByText(/Inputs changed — stir again/)).toBeVisible();
  await expect(page.getByText("Gift circles", { exact: true })).toBeVisible();
});

test("GoT presets generate constrained gifts and can be cleared", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Game of Thrones", { exact: true }).click();
  await expect(page.getByText(/Fan-curated relationships/)).toBeVisible();
  await expect(page.getByRole("list", { name: "Current pair rules" }).getByRole("listitem")).toHaveCount(7);

  await page.getByText("Secret Santa", { exact: true }).click();
  await page.getByRole("button", { name: "Stir & scramble" }).click();
  await expect(page.getByText("Gift circles", { exact: true })).toBeVisible();
  await expect(page.getByText(/Jon Snow gives to Samwell Tarly/)).toBeAttached();

  await page.getByRole("button", { name: "Clear all pair rules" }).click();
  await expect(page.getByText(/Inputs changed — stir again/)).toBeVisible();
  await expect(page.getByRole("list", { name: "Current pair rules" })).toHaveCount(0);
});
