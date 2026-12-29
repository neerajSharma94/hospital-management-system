import request from "supertest";
import { createApp } from "../src/app.js";
import type { Role } from "../src/modules/users/roles.js";
import { UserModel } from "../src/modules/users/user.model.js";
import { hashPassword } from "../src/modules/users/user.service.js";

export const app = createApp();
export const api = () => request(app);

export const PASSWORD = "Passw0rd!";

export async function createUser(role: Role, overrides: { username?: string; isActive?: boolean } = {}) {
    const username = overrides.username ?? `${role.replace("_", "")}${Math.random().toString(36).slice(2, 8)}`;
    return UserModel.create({
        username,
        fullName: `Test ${role}`,
        role,
        password: await hashPassword(PASSWORD),
        isActive: overrides.isActive ?? true,
    });
}

/** Creates a user with the given role and returns a bearer header for them. */
export async function loginAs(role: Role) {
    const user = await createUser(role);
    const res = await api().post("/api/v1/auth/login").send({ username: user.username, password: PASSWORD });
    return { user, auth: { Authorization: `Bearer ${res.body.token as string}` } };
}
