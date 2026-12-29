import { describe, expect, it } from "vitest";
import { PASSWORD, api, createUser } from "./helpers.js";

describe("POST /api/v1/auth/login", () => {
    it("returns a token and the user without the password hash", async () => {
        const user = await createUser("doctor", { username: "dr.house" });
        const res = await api().post("/api/v1/auth/login").send({ username: "Dr.House", password: PASSWORD });

        expect(res.status).toBe(200);
        expect(res.body.token).toEqual(expect.any(String));
        expect(res.body.user).toMatchObject({ id: String(user._id), username: "dr.house", role: "doctor" });
        expect(res.body.user).not.toHaveProperty("password");
        expect(res.body.user).not.toHaveProperty("_id");
    });

    it("gives the same error for a wrong password and an unknown user", async () => {
        await createUser("nurse", { username: "nina" });
        const wrongPassword = await api().post("/api/v1/auth/login").send({ username: "nina", password: "nope" });
        const unknownUser = await api().post("/api/v1/auth/login").send({ username: "ghost", password: "nope" });

        expect(wrongPassword.status).toBe(401);
        expect(unknownUser.status).toBe(401);
        expect(wrongPassword.body).toEqual(unknownUser.body);
    });

    it("blocks deactivated accounts", async () => {
        await createUser("nurse", { username: "former", isActive: false });
        const res = await api().post("/api/v1/auth/login").send({ username: "former", password: PASSWORD });
        expect(res.status).toBe(403);
    });

    it("validates the body", async () => {
        const res = await api().post("/api/v1/auth/login").send({ username: "" });
        expect(res.status).toBe(400);
        expect(res.body.error.details).toEqual(expect.arrayContaining([expect.objectContaining({ path: "password" })]));
    });
});

describe("GET /api/v1/auth/me", () => {
    it("requires a token", async () => {
        expect((await api().get("/api/v1/auth/me")).status).toBe(401);
    });

    it("rejects an invalid token", async () => {
        const res = await api().get("/api/v1/auth/me").set("Authorization", "Bearer not-a-jwt");
        expect(res.status).toBe(401);
        expect(res.body.error.message).toBe("Invalid token");
    });

    it("returns the current user", async () => {
        await createUser("hospital_admin", { username: "boss" });
        const login = await api().post("/api/v1/auth/login").send({ username: "boss", password: PASSWORD });
        const res = await api().get("/api/v1/auth/me").set("Authorization", `Bearer ${login.body.token}`);

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({ username: "boss", role: "hospital_admin" });
        expect(res.body.lastLoginAt).toEqual(expect.any(String));
    });
});

describe("POST /api/v1/auth/change-password", () => {
    async function login(username: string, password = PASSWORD) {
        return api().post("/api/v1/auth/login").send({ username, password });
    }

    it("changes the password after verifying the current one", async () => {
        await createUser("nurse", { username: "changer" });
        const { body } = await login("changer");
        const auth = { Authorization: `Bearer ${body.token}` };

        const wrong = await api()
            .post("/api/v1/auth/change-password")
            .set(auth)
            .send({ currentPassword: "nope", newPassword: "NewPassw0rd" });
        expect(wrong.status).toBe(400);
        expect(wrong.body.error.details[0].path).toBe("currentPassword");

        const ok = await api()
            .post("/api/v1/auth/change-password")
            .set(auth)
            .send({ currentPassword: PASSWORD, newPassword: "NewPassw0rd" });
        expect(ok.status).toBe(204);
        expect((await login("changer")).status).toBe(401);
        expect((await login("changer", "NewPassw0rd")).status).toBe(200);
    });
});
