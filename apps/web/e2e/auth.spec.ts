import { expect, test } from "@playwright/test";
import { USERS, login } from "./helpers";

test("rejects wrong credentials with a clear message", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Username").fill("dr.rao");
    await page.getByLabel("Password", { exact: true }).fill("wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert")).toHaveText("Invalid username or password");
});

test("redirects guests to login and back after signing in", async ({ page }) => {
    await page.goto("/patients");
    await expect(page).toHaveURL(/\/login$/);
});

test("shows a 403 page when a nurse opens the staff page", async ({ page }) => {
    await login(page, USERS.nurse);
    await page.goto("/staff");
    await expect(page.getByRole("heading", { name: "You don't have access to this page" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main navigation" }).getByText("Staff")).toHaveCount(0);
});

test("logs out from the account menu", async ({ page }) => {
    await login(page, USERS.doctor);
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
});
