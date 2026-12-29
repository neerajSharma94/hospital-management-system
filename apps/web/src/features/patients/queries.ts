import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { patientsApi, type ListPatientsParams, type MeasurementBody, type PatientBody } from "../../api/endpoints";

export const patientKeys = {
    all: ["patients"] as const,
    list: (params: ListPatientsParams) => ["patients", "list", params] as const,
    detail: (id: string) => ["patients", "detail", id] as const,
    measurements: (id: string, from?: string) => ["patients", "measurements", id, from ?? "all"] as const,
};

export function usePatientList(params: ListPatientsParams) {
    return useQuery({
        queryKey: patientKeys.list(params),
        queryFn: () => patientsApi.list(params),
        placeholderData: keepPreviousData,
    });
}

export function usePatient(id: string) {
    return useQuery({ queryKey: patientKeys.detail(id), queryFn: () => patientsApi.get(id) });
}

export function useMeasurements(id: string, from?: string) {
    return useQuery({
        queryKey: patientKeys.measurements(id, from),
        queryFn: () => patientsApi.measurements(id, { from }),
        placeholderData: keepPreviousData,
    });
}

export function useSavePatient() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, body }: { id?: string; body: PatientBody }) =>
            id ? patientsApi.update(id, body) : patientsApi.create(body),
        onSuccess: (patient) => {
            queryClient.setQueryData(patientKeys.detail(patient.id), patient);
            return queryClient.invalidateQueries({ queryKey: ["patients", "list"] });
        },
    });
}

export function useRecordMeasurement(patientId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: MeasurementBody) => patientsApi.recordMeasurement(patientId, body),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: patientKeys.all }),
    });
}
