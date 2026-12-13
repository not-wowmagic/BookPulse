import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The frozen demo response (commit 005). Intercepted in the browser, so the
// suite never needs Supabase, Redis, source tokens or a cron secret.
const fixture = JSON.parse(
  readFileSync(
    fileURLToPath(new URL("../../backend/tests/fixtures/trendingDemoResponse.json", import.meta.url)),
    "utf8",
  ),
) as { books: unknown[] };

const PLATFORM_HEADINGS = ["BookTokPH", "r/phbookclub", "Goodreads"];

test("built app renders the trending page from the frozen fixture", async ({ page }, testInfo) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(String(error)));

  await page.route("**/api/trending", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(fixture) }),
  );

  await page.goto("/", { waitUntil: "networkidle" });

  // One table per platform board, each with its platform heading.
  await expect(page.locator('#trending-board [role="table"]')).toHaveCount(3);
  for (const heading of PLATFORM_HEADINGS) {
    await expect(page.locator("#trending-board").getByText(heading, { exact: true }).first()).toBeVisible();
  }

  // Rows come from the fixture: 12 board rows (4 per board, Fourth Wing on two).
  await expect(page.locator('#trending-board [role="row"][aria-label]')).toHaveCount(12);

  // No horizontal overflow, the failure mode that matters at 390px.
  const layout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    layout.scrollWidth,
    `horizontal overflow at ${layout.innerWidth}px: scrollWidth ${layout.scrollWidth}`,
  ).toBeLessThanOrEqual(layout.innerWidth + 1);

  const screenshot = testInfo.outputPath(`smoke-${testInfo.project.name}.png`);
  await page.screenshot({ path: screenshot, fullPage: true });
  await testInfo.attach("smoke-screenshot", { path: screenshot, contentType: "image/png" });

  expect(pageErrors, "uncaught page errors").toEqual([]);
  expect(consoleErrors, "console errors").toEqual([]);
});
