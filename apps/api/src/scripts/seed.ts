/**
 * Creates the first admin account (required to log in at all) and, with
 * `--demo`, sample staff, patients and a week of vitals for each patient.
 *
 *   npm run seed            # admin only
 *   npm run seed -- --demo  # admin + demo data
 */
import { overallStatus } from "@hms/shared";
import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../lib/db.js";
import { logger } from "../lib/logger.js";
import { MeasurementModel } from "../modules/measurements/measurement.model.js";
import { PatientModel } from "../modules/patients/patient.model.js";
import type { CreatePatientInput } from "../modules/patients/patient.schemas.js";
import { createPatient } from "../modules/patients/patient.service.js";
import type { Role } from "../modules/users/roles.js";
import { UserModel } from "../modules/users/user.model.js";
import { hashPassword } from "../modules/users/user.service.js";

const DEMO_PASSWORD = "Demo@12345";

const DEMO_STAFF: { username: string; fullName: string; role: Role }[] = [
    { username: "hadmin", fullName: "Priya Mehta", role: "hospital_admin" },
    { username: "dr.rao", fullName: "Dr. Arjun Rao", role: "doctor" },
    { username: "dr.iyer", fullName: "Dr. Kavya Iyer", role: "doctor" },
    { username: "nurse.anita", fullName: "Anita Singh", role: "nurse" },
    { username: "nurse.rahul", fullName: "Rahul Verma", role: "nurse" },
];

interface VitalsProfile {
    heartRate: number;
    systolic: number;
    diastolic: number;
    spo2: number;
    temperatureC: number;
    /** Per-day drift applied over the last few days, to tell a story on the chart. */
    trend?: Partial<Record<"heartRate" | "systolic" | "diastolic" | "spo2" | "temperatureC", number>>;
}

const DEMO_PATIENTS: {
    patient: Omit<CreatePatientInput, "dateOfBirth"> & { dateOfBirth: Date };
    vitals?: VitalsProfile;
}[] = [
    {
        patient: {
            fullName: "Amit Kumar",
            dateOfBirth: new Date("1985-03-12"),
            gender: "male",
            bloodGroup: "B+",
            heightCm: 172,
            weightKg: 78,
        },
        vitals: { heartRate: 72, systolic: 118, diastolic: 77, spo2: 98, temperatureC: 36.7 },
    },
    {
        patient: {
            fullName: "Sneha Patel",
            dateOfBirth: new Date("1992-07-24"),
            gender: "female",
            bloodGroup: "O+",
            heightCm: 160,
            weightKg: 55,
            notes: "Allergic to penicillin.",
        },
        vitals: { heartRate: 76, systolic: 112, diastolic: 72, spo2: 99, temperatureC: 36.6 },
    },
    {
        patient: {
            fullName: "Rohan Das",
            dateOfBirth: new Date("1958-11-02"),
            gender: "male",
            bloodGroup: "A-",
            heightCm: 168,
            weightKg: 86,
            notes: "Hypertension, on amlodipine 5 mg.",
        },
        vitals: { heartRate: 80, systolic: 136, diastolic: 87, spo2: 96, temperatureC: 36.8, trend: { systolic: 1.5 } },
    },
    {
        patient: {
            fullName: "Fatima Khan",
            dateOfBirth: new Date("2001-01-30"),
            gender: "female",
            bloodGroup: "AB+",
            heightCm: 158,
            weightKg: 50,
        },
        vitals: { heartRate: 70, systolic: 108, diastolic: 70, spo2: 99, temperatureC: 36.5 },
    },
    {
        patient: {
            fullName: "Vikram Nair",
            dateOfBirth: new Date("1974-05-18"),
            gender: "male",
            bloodGroup: "O-",
            heightCm: 180,
            weightKg: 92,
            notes: "Admitted with community-acquired pneumonia.",
        },
        vitals: {
            heartRate: 88,
            systolic: 124,
            diastolic: 80,
            spo2: 95,
            temperatureC: 37.4,
            trend: { heartRate: 5, spo2: -2.5, temperatureC: 0.5 },
        },
    },
    {
        patient: {
            fullName: "Meera Joshi",
            dateOfBirth: new Date("1967-09-09"),
            gender: "female",
            bloodGroup: "B-",
            heightCm: 155,
            weightKg: 64,
            notes: "Type 2 diabetes.",
        },
        vitals: { heartRate: 84, systolic: 128, diastolic: 82, spo2: 97, temperatureC: 36.9, trend: { heartRate: 3 } },
    },
    {
        patient: {
            fullName: "Arjun Malhotra",
            dateOfBirth: new Date("1996-12-01"),
            gender: "male",
            bloodGroup: "A+",
            heightCm: 176,
            weightKg: 70,
        },
        vitals: { heartRate: 66, systolic: 116, diastolic: 74, spo2: 99, temperatureC: 36.6 },
    },
    {
        patient: {
            fullName: "Lakshmi Reddy",
            dateOfBirth: new Date("1949-04-21"),
            gender: "female",
            bloodGroup: "O+",
            heightCm: 150,
            weightKg: 58,
        },
    },
];

const READINGS_PER_PATIENT = 56; // every 6 hours for 14 days
const HOURS_BETWEEN_READINGS = 6;
const TREND_DAYS = 3;

/** Small symmetric noise so the lines look measured rather than drawn. */
function jitter(spread: number) {
    return (Math.random() - 0.5) * 2 * spread;
}

function buildReadings(profile: VitalsProfile) {
    return Array.from({ length: READINGS_PER_PATIENT }, (_, i) => {
        const hoursAgo = (READINGS_PER_PATIENT - 1 - i) * HOURS_BETWEEN_READINGS;
        const recordedAt = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
        // Vitals dip overnight and peak in the afternoon.
        const circadian = Math.sin(((recordedAt.getHours() - 9) / 24) * 2 * Math.PI);
        const trendDays = Math.max(0, TREND_DAYS - hoursAgo / 24);
        const drift = (key: keyof NonNullable<VitalsProfile["trend"]>) => (profile.trend?.[key] ?? 0) * trendDays;

        return {
            recordedAt,
            heartRate: Math.round(profile.heartRate + circadian * 4 + jitter(3) + drift("heartRate")),
            systolic: Math.round(profile.systolic + circadian * 5 + jitter(4) + drift("systolic")),
            diastolic: Math.round(profile.diastolic + circadian * 3 + jitter(3) + drift("diastolic")),
            spo2: Math.min(100, Math.round(profile.spo2 + jitter(0.8) + drift("spo2"))),
            temperatureC: Number(
                (profile.temperatureC + circadian * 0.2 + jitter(0.1) + drift("temperatureC")).toFixed(1),
            ),
        };
    });
}

async function upsertUser(username: string, fullName: string, role: Role, password: string) {
    const existing = await UserModel.findOne({ username });
    if (existing) return existing;
    const user = await UserModel.create({ username, fullName, role, password: await hashPassword(password) });
    logger.info(`Created ${role} "${username}"`);
    return user;
}

async function seed() {
    const username = process.env.SEED_ADMIN_USERNAME ?? "admin";
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (!password) throw new Error("Set SEED_ADMIN_PASSWORD to create the admin account");

    await connectDatabase(env.MONGO_URI);
    await upsertUser(username, "System Administrator", "admin", password);

    if (process.argv.includes("--demo")) {
        const staff = await Promise.all(
            DEMO_STAFF.map((s) => upsertUser(s.username, s.fullName, s.role, DEMO_PASSWORD)),
        );
        const nurse = staff.find((user) => user.role === "nurse")!;
        const actor = { id: String(nurse._id), username: nurse.username, fullName: nurse.fullName, role: nurse.role };

        if ((await PatientModel.countDocuments()) === 0) {
            for (const { patient: input, vitals } of DEMO_PATIENTS) {
                const patient = await createPatient(actor, input);
                if (!vitals) continue;
                const readings = buildReadings(vitals);
                await MeasurementModel.insertMany(
                    readings.map((reading) => ({ ...reading, patient: patient.id, recordedBy: actor.id })),
                );
                const latest = readings.at(-1)!;
                await PatientModel.updateOne(
                    { _id: patient.id },
                    { latestVitals: latest, vitalStatus: overallStatus(latest) },
                );
            }
            logger.info(`Created ${DEMO_PATIENTS.length} demo patients with vitals`);
        }
        logger.info(`Demo staff password: ${DEMO_PASSWORD}`);
    }
}

seed()
    .catch((err: unknown) => {
        logger.error({ err }, "Seeding failed");
        process.exitCode = 1;
    })
    .finally(() => disconnectDatabase());
