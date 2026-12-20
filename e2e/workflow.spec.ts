import { expect, test } from "@playwright/test";

test("upload, edit, stir, move, and export workflow", async ({ page }) => {
  await page.goto("/");

  const teamsRecipe = page.getByRole("radio", { name: /Balanced Teams/i });
  const giftsRecipe = page.getByRole("radio", { name: /Secret Santa/i });
  await teamsRecipe.focus();
  await page.keyboard.press("ArrowRight");
  await expect(giftsRecipe).toBeFocused();
  await expect(giftsRecipe).toBeChecked();
  await page.keyboard.press("ArrowLeft");
  await expect(teamsRecipe).toBeFocused();
  await expect(teamsRecipe).toBeChecked();

  await page.getByText("Import CSV", { exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles("data/example.csv");
  await page.getByRole("button", { name: "Stir & scramble" }).click();
  await expect(page.getByText("Stirring the pot…")).toBeVisible();
  await expect(page.locator(".prep-station")).toHaveAttribute("inert", "");
  await expect(page.getByRole("heading", { name: "Balanced Teams", exact: true })).toBeFocused({ timeout: 4000 });
  await expect(page.locator(".prep-station")).not.toHaveAttribute("inert", "");
  await expect(page.getByText("4 teams", { exact: true })).toBeVisible();

  const moveControl = page.getByLabel(/Move .* to another team/).first();
  await moveControl.selectOption({ index: 1 });

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("teams.csv");

  await page.getByRole("button", { name: "Edit row" }).first().click();
  await page.getByRole("textbox", { name: /Name for/i }).fill("Updated Participant");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/Inputs changed — stir again/)).toBeVisible();
  await expect(page.getByText("4 teams", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Export CSV" })).toBeDisabled();
});
