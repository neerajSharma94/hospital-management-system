import type { Paginated, Patient, User } from "../api/types";

export const doctor: User = {
    id: "u1",
    username: "dr.rao",
    fullName: "Dr. Arjun Rao",
    role: "doctor",
    isActive: true,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
};

export const nurse: User = { ...doctor, id: "u2", username: "nurse.anita", fullName: "Anita Singh", role: "nurse" };
export const hospitalAdmin: User = {
    ...doctor,
    id: "u3",
    username: "hadmin",
    fullName: "Priya Mehta",
    role: "hospital_admin",
};

export const patients: Patient[] = [
    {
        id: "p1",
        mrn: "P-000001",
        fullName: "Vikram Nair",
        dateOfBirth: "1974-05-18T00:00:00Z",
        gender: "male",
        bloodGroup: "O-",
        latestVitals: { heartRate: 118, spo2: 88, recordedAt: new Date().toISOString() },
        vitalStatus: "critical",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
    },
    {
        id: "p2",
        mrn: "P-000002",
        fullName: "Lakshmi Reddy",
        dateOfBirth: "1949-04-21T00:00:00Z",
        gender: "female",
        vitalStatus: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
    },
];

export const paginated = <T>(data: T[]): Paginated<T> => ({
    data,
    meta: { page: 1, limit: 10, total: data.length, totalPages: 1 },
});
