import { Schema, model, type InferSchemaType } from "mongoose";
import { toJSONOptions } from "../../lib/to-json.js";

const measurementSchema = new Schema(
    {
        patient: { type: Schema.Types.ObjectId, ref: "Patient", required: true },
        heartRate: { type: Number, required: true },
        temperatureC: { type: Number },
        systolic: { type: Number },
        diastolic: { type: Number },
        spo2: { type: Number },
        notes: { type: String, trim: true },
        recordedAt: { type: Date, required: true, default: () => new Date() },
        recordedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    },
    { timestamps: true, toJSON: toJSONOptions },
);

measurementSchema.index({ patient: 1, recordedAt: -1 });

export type Measurement = InferSchemaType<typeof measurementSchema>;
export const MeasurementModel = model("Measurement", measurementSchema);
