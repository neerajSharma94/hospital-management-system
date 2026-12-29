import { describe, expect, it } from "vitest";
import { api, loginAs } from "./helpers.js";

const patient = (fullName = "Jane Doe") => ({
    fullName,
    dateOfBirth: "1990-04-15",
    gender: "female",
    bloodGroup: "O+",
    heightCm: 165,
    weightKg: 60,
});

describe("patients", () => {
    it("assigns sequential medical record numbers", async () => {
        const { auth } = await loginAs("nurse");
        const first = await api().post("/api/v1/patients").set(auth).send(patient("First"));
        const second = await api().post("/api/v1/patients").set(auth).send(patient("Second"));

        expect(first.status).toBe(201);
        expect(first.body.mrn).toBe("P-000001");
        expect(second.body.mrn).toBe("P-000002");
    });

    it("restricts patient data to clinical staff", async () => {
        const { auth } = await loginAs("hospital_admin");
        expect((await api().get("/api/v1/patients").set(auth)).status).toBe(403);
    });

    it("rejects a date of birth in the future", async () => {
        const { auth } = await loginAs("nurse");
        const res = await api()
            .post("/api/v1/patients")
            .set(auth)
            .send({ ...patient(), dateOfBirth: "2999-01-01" });
        expect(res.status).toBe(400);
    });

    it("searches by name or MRN and paginates", async () => {
        const { auth } = await loginAs("doctor");
        for (const name of ["Alice Smith", "Bob Jones", "Carol Smith"]) {
            await api().post("/api/v1/patients").set(auth).send(patient(name));
        }

        const byName = await api().get("/api/v1/patients?search=smith&sort=name").set(auth);
        expect(byName.body.data.map((p: { fullName: string }) => p.fullName)).toEqual(["Alice Smith", "Carol Smith"]);

        const byMrn = await api().get("/api/v1/patients?search=P-000002").set(auth);
        expect(byMrn.body.data[0].fullName).toBe("Bob Jones");

        const page = await api().get("/api/v1/patients?limit=2&page=2").set(auth);
        expect(page.body.data).toHaveLength(1);
        expect(page.body.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
    });

    it("treats regex characters in search as plain text", async () => {
        const { auth } = await loginAs("doctor");
        await api().post("/api/v1/patients").set(auth).send(patient("Plain Name"));
        const res = await api().get("/api/v1/patients?search=.*").set(auth);
        expect(res.body.data).toHaveLength(0);
    });

    it("gets and updates a single patient", async () => {
        const { auth } = await loginAs("doctor");
        const created = await api().post("/api/v1/patients").set(auth).send(patient());

        const updated = await api()
            .patch(`/api/v1/patients/${created.body.id}`)
            .set(auth)
            .send({ weightKg: 62, notes: "Allergic to penicillin" });
        expect(updated.status).toBe(200);
        expect(updated.body).toMatchObject({ weightKg: 62, notes: "Allergic to penicillin", mrn: "P-000001" });

        const fetched = await api().get(`/api/v1/patients/${created.body.id}`).set(auth);
        expect(fetched.body.weightKg).toBe(62);
    });

    it("returns 404 for an unknown patient and 400 for a malformed id", async () => {
        const { auth } = await loginAs("doctor");
        expect((await api().get("/api/v1/patients/65f000000000000000000000").set(auth)).status).toBe(404);
        expect((await api().get("/api/v1/patients/not-an-id").set(auth)).status).toBe(400);
    });
});

describe("measurements", () => {
    async function setup() {
        const { auth } = await loginAs("nurse");
        const created = await api().post("/api/v1/patients").set(auth).send(patient());
        return { auth, patientId: created.body.id as string };
    }

    it("records vitals and updates the patient's latest vitals", async () => {
        const { auth, patientId } = await setup();
        const res = await api()
            .post(`/api/v1/patients/${patientId}/measurements`)
            .set(auth)
            .send({ heartRate: 72, temperatureC: 36.8, systolic: 120, diastolic: 80, spo2: 98 });

        expect(res.status).toBe(201);
        expect(res.body).toMatchObject({ patient: patientId, heartRate: 72, spo2: 98 });

        const fetched = await api().get(`/api/v1/patients/${patientId}`).set(auth);
        expect(fetched.body.latestVitals).toMatchObject({ heartRate: 72, systolic: 120, diastolic: 80 });
    });

    it("does not overwrite latest vitals with an older back-dated reading", async () => {
        const { auth, patientId } = await setup();
        await api().post(`/api/v1/patients/${patientId}/measurements`).set(auth).send({ heartRate: 80 });
        await api()
            .post(`/api/v1/patients/${patientId}/measurements`)
            .set(auth)
            .send({ heartRate: 60, recordedAt: "2020-01-01T10:00:00Z" });

        const fetched = await api().get(`/api/v1/patients/${patientId}`).set(auth);
        expect(fetched.body.latestVitals.heartRate).toBe(80);
    });

    it("lists measurements oldest first and filters by date range", async () => {
        const { auth, patientId } = await setup();
        const readings = [
            { heartRate: 70, recordedAt: "2024-01-01T08:00:00Z" },
            { heartRate: 75, recordedAt: "2024-01-02T08:00:00Z" },
            { heartRate: 80, recordedAt: "2024-01-03T08:00:00Z" },
        ];
        for (const reading of readings.toReversed()) {
            await api().post(`/api/v1/patients/${patientId}/measurements`).set(auth).send(reading);
        }

        const all = await api().get(`/api/v1/patients/${patientId}/measurements`).set(auth);
        expect(all.body.map((m: { heartRate: number }) => m.heartRate)).toEqual([70, 75, 80]);

        const ranged = await api()
            .get(`/api/v1/patients/${patientId}/measurements?from=2024-01-02T00:00:00Z&to=2024-01-02T23:59:59Z`)
            .set(auth);
        expect(ranged.body.map((m: { heartRate: number }) => m.heartRate)).toEqual([75]);
    });

    it("validates vital ranges and blood pressure pairs", async () => {
        const { auth, patientId } = await setup();
        const post = (body: object) => api().post(`/api/v1/patients/${patientId}/measurements`).set(auth).send(body);

        expect((await post({ heartRate: 500 })).status).toBe(400);
        expect((await post({ heartRate: 70, systolic: 120 })).status).toBe(400);
        expect((await post({ heartRate: 70, systolic: 80, diastolic: 120 })).status).toBe(400);
        expect((await post({ heartRate: 70, recordedAt: "2999-01-01T00:00:00Z" })).status).toBe(400);
    });

    it("returns 404 when recording for an unknown patient", async () => {
        const { auth } = await setup();
        const res = await api()
            .post("/api/v1/patients/65f000000000000000000000/measurements")
            .set(auth)
            .send({ heartRate: 70 });
        expect(res.status).toBe(404);
    });
});

describe("vital status", () => {
    it("is null until the first reading, then tracks the latest vitals and can be filtered", async () => {
        const { auth } = await loginAs("doctor");
        const a = await api().post("/api/v1/patients").set(auth).send(patient("Alpha"));
        const b = await api().post("/api/v1/patients").set(auth).send(patient("Bravo"));
        expect(a.body.vitalStatus).toBeNull();

        await api().post(`/api/v1/patients/${a.body.id}/measurements`).set(auth).send({ heartRate: 72, spo2: 88 });
        const alpha = await api().get(`/api/v1/patients/${a.body.id}`).set(auth);
        expect(alpha.body.vitalStatus).toBe("critical");

        await api().post(`/api/v1/patients/${a.body.id}/measurements`).set(auth).send({ heartRate: 72, spo2: 97 });
        expect((await api().get(`/api/v1/patients/${a.body.id}`).set(auth)).body.vitalStatus).toBe("normal");

        const normal = await api().get("/api/v1/patients?status=normal").set(auth);
        expect(normal.body.data.map((p: { id: string }) => p.id)).toEqual([a.body.id]);
        const none = await api().get("/api/v1/patients?status=none").set(auth);
        expect(none.body.data.map((p: { id: string }) => p.id)).toEqual([b.body.id]);
    });

    it("includes who recorded each measurement", async () => {
        const { auth } = await loginAs("nurse");
        const created = await api().post("/api/v1/patients").set(auth).send(patient());
        await api().post(`/api/v1/patients/${created.body.id}/measurements`).set(auth).send({ heartRate: 70 });
        const res = await api().get(`/api/v1/patients/${created.body.id}/measurements`).set(auth);
        expect(res.body[0].recordedBy).toMatchObject({ fullName: "Test nurse", role: "nurse" });
        expect(res.body[0].recordedBy).not.toHaveProperty("password");
    });
});
