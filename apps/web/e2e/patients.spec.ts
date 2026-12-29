import { expect, test } from "@playwright/test";
import { USERS, login, uniqueName } from "./helpers";

test("nurse registers a patient and records vitals", async ({ page }) => {
    const name = uniqueName("E2E Patient");
    await login(page, USERS.nurse);

    await page.getByRole("link", { name: "Patients", exact: true }).click();
    await page.getByRole("button", { name: "Register patient" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Full name").fill(name);
    await dialog.getByLabel("Date of birth").fill("1988-06-15");
    await dialog.getByLabel("Gender").click();
    await page.getByRole("option", { name: "Female" }).click();
    await dialog.getByRole("button", { name: "Register patient" }).click();

    // Lands on the new patient's chart with a generated MRN.
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.getByText(/^P-\d{6} · 38 years · Female$/)).toBeVisible();
    await expect(page.getByText("No vitals recorded yet")).toBeVisible();

    await page.getByRole("button", { name: "Record vitals" }).click();
    const vitals = page.getByRole("dialog");
    await vitals.getByLabel("Heart rate").fill("128");
    await vitals.getByLabel("SpO₂").fill("97");
    await vitals.getByRole("button", { name: "Save vitals" }).click();

    await expect(page.getByText("Vitals recorded")).toBeVisible();
    await expect(page.getByText(/^Latest reading (a few seconds|a minute) ago$/)).toBeVisible();
    await expect(page.getByRole("table", { name: "Vitals history" }).getByText("128 bpm")).toBeVisible();
    await expect(page.getByText("High").first()).toBeVisible();
});

test("validates vitals before submitting", async ({ page }) => {
    await login(page, USERS.nurse);
    await page.getByRole("link", { name: "Patients", exact: true }).click();
    await page.getByRole("row", { name: /Open Amit Kumar/ }).click();
    await page.getByRole("button", { name: "Record vitals" }).click();
    const vitals = page.getByRole("dialog");
    await vitals.getByLabel("Heart rate").fill("400");
    await vitals.getByLabel("Systolic").fill("120");
    await vitals.getByRole("button", { name: "Save vitals" }).click();
    await expect(vitals.getByText("Max 250")).toBeVisible();
    await expect(vitals.getByText("Enter both systolic and diastolic")).toBeVisible();
});

test("doctor filters patients by status and search, kept in the URL", async ({ page }) => {
    await login(page, USERS.doctor);
    await page.getByRole("link", { name: "Patients", exact: true }).click();

    await page.getByLabel("Status").click();
    await page.getByRole("option", { name: "Critical" }).click();
    await expect(page).toHaveURL(/status=critical/);
    await expect(page.getByRole("row", { name: /Open Vikram Nair/ })).toBeVisible();
    await expect(page.getByRole("row", { name: /Open Amit Kumar/ })).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole("row", { name: /Open Vikram Nair/ })).toBeVisible();

    await page.goto("/patients");
    await page.getByRole("searchbox", { name: "Search by name or MRN" }).fill("sneha");
    await expect(page.getByRole("row", { name: /Open Sneha Patel/ })).toBeVisible();
    await expect(page.getByRole("row", { name: /Open Rohan Das/ })).toHaveCount(0);
});

test("dashboard surfaces patients needing attention", async ({ page }) => {
    await login(page, USERS.doctor);
    await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening), Dr. Arjun/ })).toBeVisible();
    const attention = page.getByRole("heading", { name: "Needs attention", level: 2 }).locator("../..");
    await expect(attention.getByText("Vikram Nair")).toBeVisible();
    await attention.getByText("Vikram Nair").click();
    await expect(page.getByRole("heading", { name: "Vikram Nair" })).toBeVisible();
});
