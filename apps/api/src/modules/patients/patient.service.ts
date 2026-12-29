import type { QueryFilter, SortOrder } from "mongoose";
import { toDTO } from "../../lib/to-json.js";
import { HttpError } from "../../lib/http-error.js";
import { escapeRegex, paginate } from "../../lib/pagination.js";
import type { AuthUser } from "../../types/express.js";
import { nextSequence } from "./counter.model.js";
import { PatientModel, type Patient } from "./patient.model.js";
import type { CreatePatientInput, ListPatientsQuery, UpdatePatientInput } from "./patient.schemas.js";

const SORTS: Record<ListPatientsQuery["sort"], Record<string, SortOrder>> = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    name: { fullName: 1 },
};

export function formatMrn(sequence: number): string {
    return `P-${String(sequence).padStart(6, "0")}`;
}

export async function createPatient(actor: AuthUser, input: CreatePatientInput) {
    const mrn = formatMrn(await nextSequence("patient"));
    const patient = await PatientModel.create({ ...input, mrn, createdBy: actor.id });
    return toDTO(patient);
}

export async function listPatients(query: ListPatientsQuery) {
    const filter: QueryFilter<Patient> = {};
    if (query.status) filter.vitalStatus = query.status === "none" ? null : query.status;
    if (query.search) {
        const pattern = new RegExp(escapeRegex(query.search), "i");
        filter.$or = [{ fullName: pattern }, { mrn: pattern }];
    }

    const [patients, total] = await Promise.all([
        PatientModel.find(filter)
            .sort(SORTS[query.sort])
            .skip((query.page - 1) * query.limit)
            .limit(query.limit),
        PatientModel.countDocuments(filter),
    ]);
    return paginate(
        patients.map((d) => toDTO(d)),
        total,
        query,
    );
}

export async function getPatient(id: string) {
    const patient = await PatientModel.findById(id);
    if (!patient) throw HttpError.notFound("Patient not found");
    return toDTO(patient);
}

export async function updatePatient(id: string, input: UpdatePatientInput) {
    const patient = await PatientModel.findByIdAndUpdate(id, input, { returnDocument: "after", runValidators: true });
    if (!patient) throw HttpError.notFound("Patient not found");
    return toDTO(patient);
}

export async function assertPatientExists(id: string): Promise<void> {
    const exists = await PatientModel.exists({ _id: id });
    if (!exists) throw HttpError.notFound("Patient not found");
}
