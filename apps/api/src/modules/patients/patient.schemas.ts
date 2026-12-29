import { z } from "zod";
import { VITAL_STATUSES } from "@hms/shared";
import { paginationQuerySchema } from "../../lib/pagination.js";
import { BLOOD_GROUPS, GENDERS } from "./patient.model.js";

export const vitalsSchema = z
    .object({
        heartRate: z.number().optional(),
        temperatureC: z.number().optional(),
        systolic: z.number().optional(),
        diastolic: z.number().optional(),
        spo2: z.number().optional(),
        recordedAt: z.iso.datetime().optional(),
    })
    .openapi("Vitals");

export const patientSchema = z
    .object({
        id: z.string(),
        mrn: z.string().openapi({ example: "P-000042", description: "Medical record number" }),
        fullName: z.string(),
        dateOfBirth: z.iso.datetime(),
        gender: z.enum(GENDERS),
        bloodGroup: z.enum(BLOOD_GROUPS).optional(),
        phone: z.string().optional(),
        heightCm: z.number().optional(),
        weightKg: z.number().optional(),
        notes: z.string().optional(),
        latestVitals: vitalsSchema.optional(),
        vitalStatus: z.enum(VITAL_STATUSES).nullable(),
        createdBy: z.string(),
        createdAt: z.iso.datetime(),
        updatedAt: z.iso.datetime(),
    })
    .openapi("Patient");

const pastDate = z.coerce
    .date()
    .refine((date) => date <= new Date(), "Date of birth cannot be in the future")
    .refine((date) => date.getFullYear() >= 1900, "Date of birth is too far in the past");

export const createPatientSchema = z
    .object({
        fullName: z.string().trim().min(2).max(100),
        dateOfBirth: pastDate.openapi({ type: "string", format: "date", example: "1990-04-15" }),
        gender: z.enum(GENDERS),
        bloodGroup: z.enum(BLOOD_GROUPS).optional(),
        phone: z
            .string()
            .trim()
            .regex(/^\+?[\d\s-]{7,20}$/, "Invalid phone number")
            .optional(),
        heightCm: z.number().min(30).max(272).optional(),
        weightKg: z.number().min(1).max(500).optional(),
        notes: z.string().trim().max(1000).optional(),
    })
    .openapi("CreatePatientInput");

export const updatePatientSchema = createPatientSchema
    .partial()
    .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update")
    .openapi("UpdatePatientInput");

export const listPatientsQuerySchema = paginationQuerySchema.extend({
    search: z.string().trim().max(64).optional().openapi({ description: "Matches name or MRN" }),
    sort: z.enum(["newest", "oldest", "name"]).default("newest"),
    status: z
        .enum([...VITAL_STATUSES, "none"])
        .optional()
        .openapi({ description: "Filter by latest vitals status; `none` means no readings yet" }),
});

export type CreatePatientInput = z.infer<typeof createPatientSchema>;
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>;
export type ListPatientsQuery = z.infer<typeof listPatientsQuerySchema>;
