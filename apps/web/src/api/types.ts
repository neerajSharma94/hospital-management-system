import type { Role, VitalStatus } from "@hms/shared";

export { MANAGEABLE_ROLES, ROLE_LABELS, ROLES, type Role } from "@hms/shared";

export interface User {
    id: string;
    username: string;
    fullName: string;
    role: Role;
    isActive: boolean;
    lastLoginAt?: string;
    createdAt: string;
    updatedAt: string;
}

export interface Paginated<T> {
    data: T[];
    meta: { page: number; limit: number; total: number; totalPages: number };
}

export type Gender = "male" | "female" | "other";
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export interface Vitals {
    heartRate?: number;
    temperatureC?: number;
    systolic?: number;
    diastolic?: number;
    spo2?: number;
    recordedAt?: string;
}

export interface Patient {
    id: string;
    mrn: string;
    fullName: string;
    dateOfBirth: string;
    gender: Gender;
    bloodGroup?: BloodGroup;
    phone?: string;
    heightCm?: number;
    weightKg?: number;
    notes?: string;
    latestVitals?: Vitals;
    vitalStatus: VitalStatus | null;
    createdAt: string;
    updatedAt: string;
}

export interface StaffRef {
    id: string;
    fullName: string;
    role: Role;
}

export interface Measurement extends Vitals {
    id: string;
    patient: string;
    heartRate: number;
    notes?: string;
    recordedAt: string;
    recordedBy: StaffRef | null;
}

export interface ApiErrorBody {
    error: { message: string; details?: { path: string; message: string }[] };
}

export interface ClinicalDashboard {
    kind: "clinical";
    totals: { patients: number; newThisWeek: number; readingsToday: number };
    byStatus: Record<VitalStatus | "none", number>;
    attention: Pick<Patient, "id" | "fullName" | "mrn" | "vitalStatus" | "latestVitals">[];
    recentReadings: (Omit<Measurement, "patient"> & { patient: Pick<Patient, "id" | "fullName" | "mrn"> | null })[];
}

export interface StaffDashboard {
    kind: "staff";
    totals: { staff: number; active: number; inactive: number; patients: number };
    byRole: Partial<Record<Role, number>>;
    recentStaff: User[];
}

export type Dashboard = ClinicalDashboard | StaffDashboard;
