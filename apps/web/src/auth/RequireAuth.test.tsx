import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { nurse } from "../test/fixtures";
import { renderRoutes } from "../test/render";
import { server } from "../test/server";
import { RequireAuth } from "./RequireAuth";

const routes = [
    { path: "/login", element: <h1>Login</h1> },
    {
        path: "/staff",
        element: (
            <RequireAuth roles={["admin", "hospital_admin"]}>
                <h1>Staff</h1>
            </RequireAuth>
        ),
    },
    {
        path: "/patients",
        element: (
            <RequireAuth roles={["doctor", "nurse"]}>
                <h1>Patients</h1>
            </RequireAuth>
        ),
    },
];

describe("RequireAuth", () => {
    it("sends guests to the login page", async () => {
        renderRoutes({ path: "/patients", routes, authenticated: false });
        expect(await screen.findByRole("heading", { name: "Login" })).toBeInTheDocument();
    });

    it("lets users with an allowed role through", async () => {
        server.use(http.get("*/api/v1/auth/me", () => HttpResponse.json(nurse)));
        renderRoutes({ path: "/patients", routes });
        expect(await screen.findByRole("heading", { name: "Patients" })).toBeInTheDocument();
    });

    it("shows a 403 page to users without the role", async () => {
        server.use(http.get("*/api/v1/auth/me", () => HttpResponse.json(nurse)));
        renderRoutes({ path: "/staff", routes });
        expect(await screen.findByText("You don't have access to this page")).toBeInTheDocument();
    });

    it("logs out when the stored token is rejected", async () => {
        server.use(
            http.get("*/api/v1/auth/me", () =>
                HttpResponse.json({ error: { message: "Invalid token" } }, { status: 401 }),
            ),
        );
        renderRoutes({ path: "/patients", routes });
        expect(await screen.findByRole("heading", { name: "Login" })).toBeInTheDocument();
    });
});
