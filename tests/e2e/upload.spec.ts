import { test, expect } from "@playwright/test";
import path from "path";

test("upload sample PDF and show extracted regions", async ({ page }) => {
  await page.goto("/");

  const samplePath = path.join(process.cwd(), "samples", "sample-letter.pdf");

  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles(samplePath);

  await expect(page.getByText("Document preview")).toBeVisible({ timeout: 60000 });
  await expect(page.getByRole("heading", { name: "Letterhead" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Footer" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Signature" })).toBeVisible();
});
