import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { TOKEN_KEY } from "../../api/client";
import { doctor } from "../../test/fixtures";
import { renderRoutes } from "../../test/render";
import { server } from "../../test/server";
import LoginPage from "./LoginPage";

const routes = [
    { path: "/login", element: <LoginPage /> },
    { path: "/dashboard", element: <h1>Dashboard</h1> },
];

describe("LoginPage", () => {
    it("validates required fields before calling the API", async () => {
        renderRoutes({ path: "/login", routes, authenticated: false });
        await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
        expect(await screen.findByText("Enter your username")).toBeInTheDocument();
        expect(screen.getByText("Enter your password")).toBeInTheDocument();
    });

    it("shows the server's error message on bad credentials", async () => {
        server.use(
            http.post("*/api/v1/auth/login", () =>
                HttpResponse.json({ error: { message: "Invalid username or password" } }, { status: 401 }),
            ),
        );
        renderRoutes({ path: "/login", routes, authenticated: false });
        await userEvent.type(screen.getByLabelText("Username"), "dr.rao");
        await userEvent.type(screen.getByLabelText("Password"), "wrong");
        await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
        expect(await screen.findByRole("alert")).toHaveTextContent("Invalid username or password");
        expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    });

    it("stores the token and goes to the dashboard on success", async () => {
        server.use(
            http.post("*/api/v1/auth/login", () => HttpResponse.json({ token: "jwt", expiresIn: "1d", user: doctor })),
        );
        renderRoutes({ path: "/login", routes, authenticated: false });
        await userEvent.type(screen.getByLabelText("Username"), "dr.rao");
        await userEvent.type(screen.getByLabelText("Password"), "Demo@12345");
        await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
        expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
        expect(localStorage.getItem(TOKEN_KEY)).toBe("jwt");
    });

    it("toggles password visibility", async () => {
        renderRoutes({ path: "/login", routes, authenticated: false });
        const input = screen.getByLabelText("Password");
        expect(input).toHaveAttribute("type", "password");
        await userEvent.click(screen.getByRole("button", { name: "Show password" }));
        expect(input).toHaveAttribute("type", "text");
    });
});
