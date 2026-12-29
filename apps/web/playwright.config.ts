import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_WEB_PORT ?? 4173);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

/**
 * End-to-end tests run against the real API and a seeded database
 * (`npm run seed:demo` from the repo root). Locally they use the installed
 * Chrome; CI installs Playwright's Chromium.
 */
export default defineConfig({
    testDir: "./e2e",
    fullyParallel: false,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
    use: {
        baseURL,
        trace: "retain-on-failure",
        viewport: { width: 1440, height: 900 },
        colorScheme: "light",
    },
    projects: [
        {
            name: "chromium",
            use: {
                ...devices["Desktop Chrome"],
                viewport: { width: 1440, height: 900 },
                channel: process.env.CI ? undefined : "chrome",
            },
            grepInvert: /@screenshots/,
        },
        {
            name: "screenshots",
            use: {
                ...devices["Desktop Chrome"],
                viewport: { width: 1440, height: 900 },
                channel: process.env.CI ? undefined : "chrome",
            },
            grep: /@screenshots/,
        },
    ],
    webServer: process.env.E2E_BASE_URL
        ? undefined
        : {
              command: `npm run build && npx vite preview --port ${port} --strictPort`,
              url: baseURL,
              reuseExistingServer: !process.env.CI,
              timeout: 120_000,
          },
});
