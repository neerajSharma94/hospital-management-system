import { Router } from "express";
import { z } from "zod";
import { bearerAuth, errorResponses, registry } from "../../lib/openapi.js";
import { paginatedResponseSchema } from "../../lib/pagination.js";
import { authenticate } from "../../middleware/authenticate.js";
import { authorize } from "../../middleware/authorize.js";
import {
    createMeasurementSchema,
    listMeasurementsQuerySchema,
    measurementSchema,
    patientIdParamsSchema,
} from "../measurements/measurement.schemas.js";
import { listMeasurements, recordMeasurement } from "../measurements/measurement.service.js";
import { CLINICAL_ROLES } from "../users/roles.js";
import { createPatientSchema, listPatientsQuerySchema, patientSchema, updatePatientSchema } from "./patient.schemas.js";
import { createPatient, getPatient, listPatients, updatePatient } from "./patient.service.js";

export const patientRouter = Router();

patientRouter.use(authenticate, authorize(...CLINICAL_ROLES));

patientRouter.get("/", async (req, res) => {
    res.json(await listPatients(listPatientsQuerySchema.parse(req.query)));
});

patientRouter.post("/", async (req, res) => {
    res.status(201).json(await createPatient(req.user!, createPatientSchema.parse(req.body)));
});

patientRouter.get("/:patientId", async (req, res) => {
    const { patientId } = patientIdParamsSchema.parse(req.params);
    res.json(await getPatient(patientId));
});

patientRouter.patch("/:patientId", async (req, res) => {
    const { patientId } = patientIdParamsSchema.parse(req.params);
    res.json(await updatePatient(patientId, updatePatientSchema.parse(req.body)));
});

patientRouter.get("/:patientId/measurements", async (req, res) => {
    const { patientId } = patientIdParamsSchema.parse(req.params);
    res.json(await listMeasurements(patientId, listMeasurementsQuerySchema.parse(req.query)));
});

patientRouter.post("/:patientId/measurements", async (req, res) => {
    const { patientId } = patientIdParamsSchema.parse(req.params);
    res.status(201).json(await recordMeasurement(req.user!, patientId, createMeasurementSchema.parse(req.body)));
});

const security = [{ [bearerAuth.name]: [] }];
const json = <T extends z.ZodType>(schema: T) => ({ content: { "application/json": { schema } } });

registry.registerPath({
    method: "get",
    path: "/patients",
    tags: ["Patients"],
    security,
    summary: "List patients (doctors and nurses)",
    request: { query: listPatientsQuerySchema },
    responses: {
        200: { description: "Paginated patients", ...json(paginatedResponseSchema(patientSchema)) },
        401: errorResponses[401],
        403: errorResponses[403],
    },
});

registry.registerPath({
    method: "post",
    path: "/patients",
    tags: ["Patients"],
    security,
    summary: "Register a new patient",
    request: { body: json(createPatientSchema) },
    responses: { 201: { description: "Created", ...json(patientSchema) }, 400: errorResponses[400] },
});

registry.registerPath({
    method: "get",
    path: "/patients/{patientId}",
    tags: ["Patients"],
    security,
    summary: "Get a patient",
    request: { params: patientIdParamsSchema },
    responses: { 200: { description: "Patient", ...json(patientSchema) }, 404: errorResponses[404] },
});

registry.registerPath({
    method: "patch",
    path: "/patients/{patientId}",
    tags: ["Patients"],
    security,
    summary: "Update patient details",
    request: { params: patientIdParamsSchema, body: json(updatePatientSchema) },
    responses: { 200: { description: "Updated", ...json(patientSchema) }, 404: errorResponses[404] },
});

registry.registerPath({
    method: "get",
    path: "/patients/{patientId}/measurements",
    tags: ["Measurements"],
    security,
    summary: "Get a patient's vitals history (oldest first)",
    request: { params: patientIdParamsSchema, query: listMeasurementsQuerySchema },
    responses: { 200: { description: "Measurements", ...json(z.array(measurementSchema)) }, 404: errorResponses[404] },
});

registry.registerPath({
    method: "post",
    path: "/patients/{patientId}/measurements",
    tags: ["Measurements"],
    security,
    summary: "Record vitals for a patient",
    request: { params: patientIdParamsSchema, body: json(createMeasurementSchema) },
    responses: {
        201: { description: "Recorded", ...json(measurementSchema) },
        400: errorResponses[400],
        404: errorResponses[404],
    },
});
