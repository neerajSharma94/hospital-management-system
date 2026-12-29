import { describe, expect, it } from "vitest";
import { api, createUser, loginAs } from "./helpers.js";

const newUser = (role: string, username = `new.${role}`) => ({
    username,
    fullName: "New Person",
    password: "Str0ngPass",
    role,
});

describe("POST /api/v1/users", () => {
    it("lets an admin create a hospital admin", async () => {
        const { auth } = await loginAs("admin");
        const res = await api().post("/api/v1/users").set(auth).send(newUser("hospital_admin"));

        expect(res.status).toBe(201);
        expect(res.body).toMatchObject({ username: "new.hospital_admin", role: "hospital_admin", isActive: true });
        expect(res.body).not.toHaveProperty("password");
    });

    it("lets a hospital admin create doctors and nurses but not other hospital admins", async () => {
        const { auth } = await loginAs("hospital_admin");

        expect((await api().post("/api/v1/users").set(auth).send(newUser("doctor"))).status).toBe(201);
        expect((await api().post("/api/v1/users").set(auth).send(newUser("nurse"))).status).toBe(201);
        expect((await api().post("/api/v1/users").set(auth).send(newUser("hospital_admin"))).status).toBe(403);
        expect((await api().post("/api/v1/users").set(auth).send(newUser("admin"))).status).toBe(403);
    });

    it("forbids clinical staff from managing users", async () => {
        const { auth } = await loginAs("nurse");
        expect((await api().post("/api/v1/users").set(auth).send(newUser("doctor"))).status).toBe(403);
        expect((await api().get("/api/v1/users").set(auth)).status).toBe(403);
    });

    it("rejects duplicate usernames with 409", async () => {
        const { auth } = await loginAs("admin");
        await api().post("/api/v1/users").set(auth).send(newUser("doctor", "same.name"));
        const res = await api().post("/api/v1/users").set(auth).send(newUser("nurse", "same.name"));

        expect(res.status).toBe(409);
        expect(res.body.error.message).toMatch(/username/);
    });

    it("enforces the password policy", async () => {
        const { auth } = await loginAs("admin");
        const res = await api()
            .post("/api/v1/users")
            .set(auth)
            .send({ ...newUser("doctor"), password: "short" });
        expect(res.status).toBe(400);
    });
});

describe("GET /api/v1/users", () => {
    it("only lists roles the caller can manage, with pagination and search", async () => {
        await createUser("hospital_admin");
        await createUser("doctor", { username: "dr.strange" });
        await createUser("nurse", { username: "nurse.joy" });
        const { auth } = await loginAs("hospital_admin");

        const all = await api().get("/api/v1/users").set(auth);
        expect(all.status).toBe(200);
        expect(all.body.data.map((u: { role: string }) => u.role).sort()).toEqual(["doctor", "nurse"]);
        expect(all.body.meta).toEqual({ page: 1, limit: 20, total: 2, totalPages: 1 });

        const search = await api().get("/api/v1/users?search=strange").set(auth);
        expect(search.body.data).toHaveLength(1);
        expect(search.body.data[0].username).toBe("dr.strange");

        expect((await api().get("/api/v1/users?role=hospital_admin").set(auth)).status).toBe(403);
    });
});

describe("PATCH /api/v1/users/:id", () => {
    it("deactivating a user revokes their access immediately", async () => {
        const { auth: adminAuth } = await loginAs("admin");
        const { user: nurse, auth: nurseAuth } = await loginAs("nurse");
        expect((await api().get("/api/v1/patients").set(nurseAuth)).status).toBe(200);

        const res = await api().patch(`/api/v1/users/${nurse._id}`).set(adminAuth).send({ isActive: false });
        expect(res.status).toBe(200);
        expect(res.body.isActive).toBe(false);

        expect((await api().get("/api/v1/patients").set(nurseAuth)).status).toBe(401);
    });

    it("prevents deactivating yourself", async () => {
        const { user, auth } = await loginAs("admin");
        const res = await api().patch(`/api/v1/users/${user._id}`).set(auth).send({ isActive: false });
        expect(res.status).toBe(400);
    });

    it("validates the id", async () => {
        const { auth } = await loginAs("admin");
        expect((await api().patch("/api/v1/users/123").set(auth).send({ isActive: false })).status).toBe(400);
    });
});

describe("password reset by a manager", () => {
    it("lets a hospital admin reset a nurse's password", async () => {
        const { auth } = await loginAs("hospital_admin");
        const nurse = await createUser("nurse", { username: "forgetful" });
        const res = await api().patch(`/api/v1/users/${nurse._id}`).set(auth).send({ password: "Fresh1234" });
        expect(res.status).toBe(200);

        const login = await api().post("/api/v1/auth/login").send({ username: "forgetful", password: "Fresh1234" });
        expect(login.status).toBe(200);
    });

    it("does not let a hospital admin reset an admin's password", async () => {
        const { auth } = await loginAs("hospital_admin");
        const admin = await createUser("admin");
        const res = await api().patch(`/api/v1/users/${admin._id}`).set(auth).send({ password: "Fresh1234" });
        expect(res.status).toBe(403);
    });
});
