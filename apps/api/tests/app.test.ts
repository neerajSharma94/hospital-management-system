import { describe, expect, it } from "vitest";
import { api } from "./helpers.js";

describe("app", () => {
    it("reports health with database status", async () => {
        const res = await api().get("/health");
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ status: "ok", database: "up" });
    });

    it("returns a JSON 404 for unknown routes", async () => {
        const res = await api().get("/api/v1/nope");
        expect(res.status).toBe(404);
        expect(res.body.error.message).toMatch(/not found/i);
    });

    it("rejects malformed JSON with 400", async () => {
        const res = await api().post("/api/v1/auth/login").set("Content-Type", "application/json").send("{bad json");
        expect(res.status).toBe(400);
        expect(res.body.error.message).toBe("Malformed JSON body");
    });

    it("serves an OpenAPI document covering every route", async () => {
        const res = await api().get("/api/openapi.json");
        expect(res.status).toBe(200);
        expect(Object.keys(res.body.paths)).toEqual(
            expect.arrayContaining([
                "/auth/login",
                "/auth/me",
                "/users",
                "/users/{id}",
                "/patients",
                "/patients/{patientId}",
                "/patients/{patientId}/measurements",
                "/dashboard",
                "/auth/change-password",
            ]),
        );
    });

    it("sets security headers", async () => {
        const res = await api().get("/health");
        expect(res.headers["x-content-type-options"]).toBe("nosniff");
        expect(res.headers["x-powered-by"]).toBeUndefined();
    });
});
