import { expect, test } from "@playwright/test";
import { USERS, login, uniqueName } from "./helpers";

test("hospital admin adds a nurse, deactivates and reactivates them", async ({ page }) => {
    const fullName = uniqueName("Nurse");
    const username = fullName.toLowerCase().replace(/\s+/g, ".");
    await login(page, USERS.hospitalAdmin);

    await page.getByRole("link", { name: "Staff", exact: true }).click();
    await page.getByRole("button", { name: "Add staff" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Full name").fill(fullName);
    await dialog.getByLabel("Username").fill(username);
    await dialog.getByLabel("Temporary password").fill("Welcome123");
    // Hospital admins can only create doctors and nurses.
    await dialog.getByLabel("Role").click();
    await expect(page.getByRole("option", { name: "Hospital Admin" })).toHaveCount(0);
    await page.getByRole("option", { name: "Nurse" }).click();
    await dialog.getByRole("button", { name: "Add staff" }).click();
    await expect(page.getByText(`${fullName} was added as Nurse`)).toBeVisible();

    await page.getByRole("searchbox", { name: "Search by name or username" }).fill(username);
    const toggle = page.getByRole("switch", { name: `${fullName} active` });
    await expect(toggle).toBeChecked();
    await toggle.click();
    await expect(page.getByText(`${fullName} deactivated`)).toBeVisible();
    await expect(toggle).not.toBeChecked();
    await toggle.click();
    await expect(toggle).toBeChecked();
});

test("rejects a duplicate username inline", async ({ page }) => {
    await login(page, USERS.admin);
    await page.getByRole("link", { name: "Staff", exact: true }).click();
    await page.getByRole("button", { name: "Add staff" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Full name").fill("Someone Else");
    await dialog.getByLabel("Username").fill("dr.rao");
    await dialog.getByLabel("Temporary password").fill("Welcome123");
    await dialog.getByRole("button", { name: "Add staff" }).click();
    await expect(dialog.getByText("This username is taken")).toBeVisible();
});
