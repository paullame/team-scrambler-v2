import { expect, test } from "@playwright/test";

test("mobile keeps stirring reachable and the seating map inside the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByText("Import CSV", { exact: true }).click();
  await page.locator('input[type="file"]').setInputFiles("data/example.csv");
  await page.getByText("Seating Plan", { exact: true }).click();

  const scramble = page.getByRole("button", { name: "Stir & scramble" });
  await expect(scramble).toBeVisible();
  await scramble.click();
  await expect(page.getByRole("heading", { name: "Seating Plan", exact: true })).toBeFocused({ timeout: 4000 });
  await expect(page.getByText("Top-down seating map")).toBeVisible();
  await expect(scramble).toBeVisible();

  await page.evaluate(() => document.fonts.ready);
  const widths = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, viewport: window.innerWidth }));
  expect(widths.page).toBeLessThanOrEqual(widths.viewport);

  const overflow = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((element) => {
        // Elements inside a horizontal scroll region (e.g. the people table) are contained by design.
        for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
          const overflowX = getComputedStyle(parent).overflowX;
          if (overflowX === "auto" || overflowX === "scroll" || overflowX === "hidden") return false;
        }
        return true;
      })
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          element: `${element.tagName.toLowerCase()}.${element.className}`,
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width),
          text: element.textContent?.trim().slice(0, 60),
        };
      })
      .filter((item) => item.width > 0 && (item.left < -1 || item.right > window.innerWidth + 1)),
  );
  expect(overflow, JSON.stringify(overflow, null, 2)).toEqual([]);
});
