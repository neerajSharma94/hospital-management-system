import { describe, expect, it } from "vitest";
import { api, createUser, loginAs } from "./helpers.js";

const patient = (fullName: string) => ({ fullName, dateOfBirth: "1980-01-01", gender: "male" });

describe("GET /api/v1/dashboard", () => {
    it("gives clinicians patient totals, a status breakdown and patients needing attention", async () => {
        const { auth } = await loginAs("nurse");
        const ids: Record<string, string> = {};
        for (const name of ["Stable Sam", "Watch Wendy", "Critical Carl", "New Nora"]) {
            ids[name] = (await api().post("/api/v1/patients").set(auth).send(patient(name))).body.id;
        }
        const record = (name: string, body: object) =>
            api().post(`/api/v1/patients/${ids[name]}/measurements`).set(auth).send(body);
        await record("Stable Sam", { heartRate: 72, spo2: 98 });
        await record("Watch Wendy", { heartRate: 110 });
        await record("Critical Carl", { heartRate: 75, spo2: 85 });

        const res = await api().get("/api/v1/dashboard").set(auth);
        expect(res.status).toBe(200);
        expect(res.body.kind).toBe("clinical");
        expect(res.body.totals).toEqual({ patients: 4, newThisWeek: 4, readingsToday: 3 });
        expect(res.body.byStatus).toEqual({ critical: 1, warning: 1, normal: 1, none: 1 });
        expect(res.body.attention.map((p: { fullName: string }) => p.fullName)).toEqual([
            "Critical Carl",
            "Watch Wendy",
        ]);
        expect(res.body.recentReadings).toHaveLength(3);
        expect(res.body.recentReadings[0].patient).toMatchObject({
            fullName: expect.any(String),
            mrn: expect.any(String),
        });
        expect(res.body.recentReadings[0].recordedBy).toMatchObject({ fullName: "Test nurse", role: "nurse" });
    });

    it("gives hospital admins staff counts for the roles they manage", async () => {
        await createUser("doctor");
        await createUser("doctor", { isActive: false });
        await createUser("nurse");
        await createUser("hospital_admin");
        const { auth } = await loginAs("hospital_admin");

        const res = await api().get("/api/v1/dashboard").set(auth);
        expect(res.body.kind).toBe("staff");
        expect(res.body.byRole).toEqual({ doctor: 2, nurse: 1 });
        expect(res.body.totals).toMatchObject({ staff: 3, active: 2, inactive: 1 });
        expect(res.body.recentStaff).toHaveLength(3);
    });
});
