import { expect, type Page } from "@playwright/test";

/** Demo accounts created by `npm run seed:demo`. */
export const USERS = {
    admin: { username: "admin", password: process.env.SEED_ADMIN_PASSWORD ?? "Admin@12345" },
    hospitalAdmin: { username: "hadmin", password: "Demo@12345" },
    doctor: { username: "dr.rao", password: "Demo@12345" },
    nurse: { username: "nurse.anita", password: "Demo@12345" },
} as const;

export async function login(page: Page, user: { username: string; password: string }) {
    await page.goto("/login");
    await page.getByLabel("Username").fill(user.username);
    await page.getByLabel("Password", { exact: true }).fill(user.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
}

export const uniqueName = (prefix: string) => `${prefix} ${Date.now().toString(36).slice(-5)}`;
