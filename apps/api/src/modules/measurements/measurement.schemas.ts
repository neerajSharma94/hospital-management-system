import { z } from "zod";

export const measurementSchema = z
    .object({
        id: z.string(),
        patient: z.string(),
        heartRate: z.number(),
        temperatureC: z.number().optional(),
        systolic: z.number().optional(),
        diastolic: z.number().optional(),
        spo2: z.number().optional(),
        notes: z.string().optional(),
        recordedAt: z.iso.datetime(),
        recordedBy: z.object({ id: z.string(), fullName: z.string(), role: z.string() }).nullable(),
        createdAt: z.iso.datetime(),
    })
    .openapi("Measurement");

export const createMeasurementSchema = z
    .object({
        heartRate: z.number().int().min(20).max(250).openapi({ description: "Beats per minute" }),
        temperatureC: z.number().min(30).max(45).optional(),
        systolic: z.number().int().min(50).max(260).optional(),
        diastolic: z.number().int().min(30).max(160).optional(),
        spo2: z.number().int().min(50).max(100).optional().openapi({ description: "Oxygen saturation (%)" }),
        notes: z.string().trim().max(500).optional(),
        recordedAt: z.coerce
            .date()
            .refine((date) => date.getTime() <= Date.now() + 60_000, "Measurement time cannot be in the future")
            .optional()
            .openapi({ type: "string", format: "date-time" }),
    })
    .refine((value) => (value.systolic === undefined) === (value.diastolic === undefined), {
        message: "Provide both systolic and diastolic blood pressure",
        path: ["diastolic"],
    })
    .refine(
        (value) => value.systolic === undefined || value.diastolic === undefined || value.systolic > value.diastolic,
        { message: "Systolic pressure must be higher than diastolic", path: ["systolic"] },
    )
    .openapi("CreateMeasurementInput");

export const listMeasurementsQuerySchema = z.object({
    from: z.coerce.date().optional().openapi({ type: "string", format: "date-time" }),
    to: z.coerce.date().optional().openapi({ type: "string", format: "date-time" }),
    limit: z.coerce.number().int().min(1).max(1000).default(200),
});

export const patientIdParamsSchema = z.object({
    patientId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid patient id"),
});

export type CreateMeasurementInput = z.infer<typeof createMeasurementSchema>;
export type ListMeasurementsQuery = z.infer<typeof listMeasurementsQuerySchema>;
