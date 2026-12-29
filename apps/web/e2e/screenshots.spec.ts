import { test, type Page } from "@playwright/test";
import { USERS, login } from "./helpers";

// Regenerates the README screenshots: npm run screenshots -w @hms/web
const OUT = "../../docs/screenshots";

async function shot(page: Page, name: string) {
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(600); // let charts finish animating
    await page.screenshot({ path: `${OUT}/${name}.png` });
}

test("capture README screenshots @screenshots", async ({ page, browser }) => {
    await page.goto("/login");
    await shot(page, "login");

    await login(page, USERS.doctor);
    await shot(page, "dashboard");

    await page.goto("/patients");
    await shot(page, "patients");

    await page.getByRole("row", { name: /Open Vikram Nair/ }).click();
    await shot(page, "patient-detail");

    const dark = await browser.newPage({ colorScheme: "dark", viewport: { width: 1440, height: 900 } });
    await login(dark, USERS.doctor);
    await dark.goto("/patients");
    await dark.getByRole("row", { name: /Open Rohan Das/ }).click();
    await dark.getByRole("button", { name: "Blood pressure" }).click();
    await shot(dark, "patient-detail-dark");
    await dark.close();

    const admin = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await login(admin, USERS.hospitalAdmin);
    await admin.goto("/staff");
    await shot(admin, "staff");
    await admin.close();
});
