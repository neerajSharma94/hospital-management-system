import { Schema, model, type InferSchemaType } from "mongoose";
import { VITAL_STATUSES } from "@hms/shared";
import { toJSONOptions } from "../../lib/to-json.js";

export const GENDERS = ["male", "female", "other"] as const;
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const vitalsSchema = new Schema(
    {
        heartRate: Number,
        temperatureC: Number,
        systolic: Number,
        diastolic: Number,
        spo2: Number,
        recordedAt: Date,
    },
    { _id: false },
);

const patientSchema = new Schema(
    {
        mrn: { type: String, required: true, unique: true },
        fullName: { type: String, required: true, trim: true },
        dateOfBirth: { type: Date, required: true },
        gender: { type: String, enum: GENDERS, required: true },
        bloodGroup: { type: String, enum: BLOOD_GROUPS },
        phone: { type: String, trim: true },
        heightCm: { type: Number },
        weightKg: { type: Number },
        notes: { type: String, trim: true },
        latestVitals: { type: vitalsSchema },
        /** Worst status across the latest vitals; null until the first reading. */
        vitalStatus: { type: String, enum: [...VITAL_STATUSES, null], default: null },
        createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    },
    { timestamps: true, toJSON: toJSONOptions },
);

patientSchema.index({ fullName: "text", mrn: "text" });
patientSchema.index({ createdAt: -1 });
patientSchema.index({ vitalStatus: 1, "latestVitals.recordedAt": -1 });

export type Patient = InferSchemaType<typeof patientSchema>;
export const PatientModel = model("Patient", patientSchema);
