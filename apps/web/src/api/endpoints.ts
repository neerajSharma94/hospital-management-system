import { api } from "./client";
import type { VitalStatus } from "@hms/shared";
import type { Dashboard, Measurement, Paginated, Patient, Role, User, Vitals } from "./types";

export interface LoginResponse {
    token: string;
    expiresIn: string;
    user: User;
}

export const authApi = {
    login: (body: { username: string; password: string }) =>
        api.post<LoginResponse>("/auth/login", body).then((r) => r.data),
    me: () => api.get<User>("/auth/me").then((r) => r.data),
    changePassword: (body: { currentPassword: string; newPassword: string }) =>
        api.post<void>("/auth/change-password", body).then(() => undefined),
};

export interface ListUsersParams {
    page?: number;
    limit?: number;
    role?: Role;
    search?: string;
}

export interface CreateUserBody {
    username: string;
    fullName: string;
    password: string;
    role: Role;
}

export const usersApi = {
    list: (params: ListUsersParams) => api.get<Paginated<User>>("/users", { params }).then((r) => r.data),
    create: (body: CreateUserBody) => api.post<User>("/users", body).then((r) => r.data),
    update: (id: string, body: { fullName?: string; isActive?: boolean; password?: string }) =>
        api.patch<User>(`/users/${id}`, body).then((r) => r.data),
};

export interface ListPatientsParams {
    page?: number;
    limit?: number;
    search?: string;
    sort?: "newest" | "oldest" | "name";
    status?: VitalStatus | "none";
}

export type PatientBody = Omit<Patient, "id" | "mrn" | "latestVitals" | "vitalStatus" | "createdAt" | "updatedAt">;

export type MeasurementBody = Omit<Vitals, "recordedAt"> & { heartRate: number; notes?: string; recordedAt?: string };

export const patientsApi = {
    list: (params: ListPatientsParams) => api.get<Paginated<Patient>>("/patients", { params }).then((r) => r.data),
    get: (id: string) => api.get<Patient>(`/patients/${id}`).then((r) => r.data),
    create: (body: PatientBody) => api.post<Patient>("/patients", body).then((r) => r.data),
    update: (id: string, body: Partial<PatientBody>) => api.patch<Patient>(`/patients/${id}`, body).then((r) => r.data),
    measurements: (id: string, params: { from?: string; to?: string } = {}) =>
        api.get<Measurement[]>(`/patients/${id}/measurements`, { params }).then((r) => r.data),
    recordMeasurement: (id: string, body: MeasurementBody) =>
        api.post<Measurement>(`/patients/${id}/measurements`, body).then((r) => r.data),
};

export const dashboardApi = {
    get: () => api.get<Dashboard>("/dashboard").then((r) => r.data),
};
