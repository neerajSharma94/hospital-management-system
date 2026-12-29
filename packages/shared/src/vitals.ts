export interface Vitals {
    heartRate?: number;
    temperatureC?: number;
    systolic?: number;
    diastolic?: number;
    spo2?: number;
}

export const VITAL_STATUSES = ["normal", "warning", "critical"] as const;
export type VitalStatus = (typeof VITAL_STATUSES)[number];
export type VitalKey = "heartRate" | "bloodPressure" | "spo2" | "temperatureC";

export interface VitalAssessment {
    status: VitalStatus;
    /** Short reason shown next to abnormal values, e.g. "High" or "Low". */
    label: string;
}

const NORMAL: VitalAssessment = { status: "normal", label: "Normal" };

/**
 * Simplified adult reference ranges used to flag readings in the UI.
 * These are display hints for staff, not clinical decision support.
 */
export const VITAL_RANGES = {
    heartRate: { low: 60, high: 100, criticalLow: 40, criticalHigh: 130, unit: "bpm", label: "Heart rate" },
    spo2: { low: 95, criticalLow: 90, unit: "%", label: "SpO₂" },
    temperatureC: { low: 36.1, high: 37.5, criticalLow: 35, criticalHigh: 39, unit: "°C", label: "Temperature" },
    bloodPressure: {
        systolicHigh: 130,
        diastolicHigh: 85,
        systolicCritical: 180,
        diastolicCritical: 120,
        unit: "mmHg",
        label: "Blood pressure",
    },
} as const;

export function assessHeartRate(bpm: number): VitalAssessment {
    const r = VITAL_RANGES.heartRate;
    if (bpm < r.criticalLow) return { status: "critical", label: "Very low" };
    if (bpm > r.criticalHigh) return { status: "critical", label: "Very high" };
    if (bpm < r.low) return { status: "warning", label: "Low" };
    if (bpm > r.high) return { status: "warning", label: "High" };
    return NORMAL;
}

export function assessSpo2(percent: number): VitalAssessment {
    const r = VITAL_RANGES.spo2;
    if (percent < r.criticalLow) return { status: "critical", label: "Very low" };
    if (percent < r.low) return { status: "warning", label: "Low" };
    return NORMAL;
}

export function assessTemperature(celsius: number): VitalAssessment {
    const r = VITAL_RANGES.temperatureC;
    if (celsius >= r.criticalHigh) return { status: "critical", label: "High fever" };
    if (celsius < r.criticalLow) return { status: "critical", label: "Hypothermia" };
    if (celsius > r.high) return { status: "warning", label: "Fever" };
    if (celsius < r.low) return { status: "warning", label: "Low" };
    return NORMAL;
}

export function assessBloodPressure(systolic: number, diastolic: number): VitalAssessment {
    const r = VITAL_RANGES.bloodPressure;
    if (systolic >= r.systolicCritical || diastolic >= r.diastolicCritical)
        return { status: "critical", label: "Crisis" };
    if (systolic >= r.systolicHigh || diastolic >= r.diastolicHigh) return { status: "warning", label: "Elevated" };
    if (systolic < 90 || diastolic < 60) return { status: "warning", label: "Low" };
    return NORMAL;
}

/** The worst status across all recorded vitals: used to flag patients in lists. */
export function overallStatus(vitals: Vitals | null | undefined): VitalStatus | null {
    if (!vitals) return null;
    const statuses: VitalStatus[] = [];
    if (vitals.heartRate !== undefined) statuses.push(assessHeartRate(vitals.heartRate).status);
    if (vitals.spo2 !== undefined) statuses.push(assessSpo2(vitals.spo2).status);
    if (vitals.temperatureC !== undefined) statuses.push(assessTemperature(vitals.temperatureC).status);
    if (vitals.systolic !== undefined && vitals.diastolic !== undefined) {
        statuses.push(assessBloodPressure(vitals.systolic, vitals.diastolic).status);
    }
    if (statuses.includes("critical")) return "critical";
    if (statuses.includes("warning")) return "warning";
    return statuses.length ? "normal" : null;
}

export function bmi(heightCm?: number, weightKg?: number): number | null {
    if (!heightCm || !weightKg) return null;
    return Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
}
