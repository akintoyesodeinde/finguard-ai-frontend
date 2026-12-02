import { expect, test } from "@playwright/test";

const DEMO_EMAIL = process.env.E2E_EMAIL || "risk@finguard.example";
const DEMO_PASSWORD = process.env.E2E_PASSWORD || "FinGuardSandbox!2026";

test("Complete FinGuard AI end-to-end fraud detection and investigation workflow", async ({ page }) => {
  test.setTimeout(180000);

  // 1. User authentication
  await page.goto("/login");
  await expect(page.getByText("FinGuard AI")).toBeVisible({ timeout: 15000 });
  await page.getByLabel("Work Email").fill(DEMO_EMAIL);
  await page.getByLabel("Sandbox Password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: /Sign In \(Server Session Cookie\)/i }).click();

  // 2. Executive dashboard loads live MySQL KPIs
  await page.waitForURL("**/dashboard", { timeout: 30000 });
  await expect(page.getByText("Executive Risk Intelligence Dashboard")).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("Transactions Monitored")).toBeVisible({ timeout: 15000 });

  // 3. Synthetic transaction generation in Simulation Lab
  await page.getByRole("link", { name: "Simulation Lab" }).click();
  await expect(page.getByText("Synthetic Transaction Simulation Laboratory")).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: /Execute Sandbox Simulation/i }).click();
  await expect(page.getByText(/Simulation ACCOUNT_TAKEOVER_BURST completed/i)).toBeVisible({ timeout: 60000 });

  // 4. Transaction monitoring & risk assessment details (with SHAP + Rescore)
  await page.getByRole("link", { name: "Transaction Monitoring" }).click();
  await expect(page.getByText("Transaction Monitoring").first()).toBeVisible({ timeout: 15000 });
  await page.locator("tbody tr").first().click({ timeout: 20000 });
  await expect(page.getByText("Final Hybrid Risk Score (0–100)")).toBeVisible({ timeout: 25000 });

  // 5. Fraud alerts & opening investigation case
  await page.getByRole("link", { name: "Fraud Alerts" }).click();
  await expect(page.getByText("Fraud Alerts Queue")).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: /Open Case/i }).first().click({ timeout: 20000 });

  // 6. Investigation workspace: comment + resolve
  await page.waitForURL("**/investigations", { timeout: 25000 });
  await expect(page.getByText("Fraud Investigation Workspace")).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder("Add forensic note...").fill("Playwright E2E forensic verification note");
  await page.getByRole("button", { name: "Post" }).click();
  await expect(page.getByText("Playwright E2E forensic verification note")).toBeVisible({ timeout: 15000 });

  // 7. Audit logs & hash chain verification
  await page.getByRole("link", { name: "Audit Logs" }).click();
  await expect(page.getByText("Tamper-Evident Audit Trail")).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: /Verify Hash Chain Integrity/i }).click();
  await expect(page.getByText(/Hash Chain Verification: PASSED/i)).toBeVisible({ timeout: 25000 });

  // 8. Report generation (PDF)
  await page.getByRole("link", { name: "Reports" }).click();
  await expect(page.getByText("Operational Reports & Exports")).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: /Generate Report/i }).click();
  await expect(page.getByText(/generated \(SHA-256/i)).toBeVisible({ timeout: 25000 });
});
