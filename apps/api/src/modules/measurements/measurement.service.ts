import type { QueryFilter } from "mongoose";
import { toDTO } from "../../lib/to-json.js";
import { overallStatus } from "@hms/shared";
import type { AuthUser } from "../../types/express.js";
import { PatientModel } from "../patients/patient.model.js";
import { assertPatientExists } from "../patients/patient.service.js";
import { MeasurementModel, type Measurement } from "./measurement.model.js";
import type { CreateMeasurementInput, ListMeasurementsQuery } from "./measurement.schemas.js";

export async function recordMeasurement(actor: AuthUser, patientId: string, input: CreateMeasurementInput) {
    await assertPatientExists(patientId);
    const measurement = await MeasurementModel.create({
        ...input,
        recordedAt: input.recordedAt ?? new Date(),
        patient: patientId,
        recordedBy: actor.id,
    });

    // Keep a denormalized copy of the most recent vitals on the patient so the
    // patient list can show them without an extra query per row.
    const { heartRate, temperatureC, systolic, diastolic, spo2, recordedAt } = measurement;
    await PatientModel.updateOne(
        {
            _id: patientId,
            $or: [
                { "latestVitals.recordedAt": { $exists: false } },
                { "latestVitals.recordedAt": { $lte: recordedAt } },
            ],
        },
        {
            latestVitals: { heartRate, temperatureC, systolic, diastolic, spo2, recordedAt },
            vitalStatus: overallStatus({
                heartRate,
                temperatureC: temperatureC ?? undefined,
                systolic: systolic ?? undefined,
                diastolic: diastolic ?? undefined,
                spo2: spo2 ?? undefined,
            }),
        },
    );

    await measurement.populate("recordedBy", "fullName role");
    return toDTO(measurement);
}

export async function listMeasurements(patientId: string, query: ListMeasurementsQuery) {
    await assertPatientExists(patientId);
    const filter: QueryFilter<Measurement> = { patient: patientId };
    if (query.from || query.to) {
        filter.recordedAt = { ...(query.from && { $gte: query.from }), ...(query.to && { $lte: query.to }) };
    }
    // Newest N, returned oldest-first so they can be charted directly.
    const measurements = await MeasurementModel.find(filter)
        .sort({ recordedAt: -1 })
        .limit(query.limit)
        .populate("recordedBy", "fullName role");
    return measurements.reverse().map((d) => toDTO(d));
}
