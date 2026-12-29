import { describe, expect, it } from "vitest";
import { assessBloodPressure, assessHeartRate, assessSpo2, assessTemperature, bmi, overallStatus } from "./vitals.js";

describe("vital sign assessment", () => {
    it.each([
        [72, "normal"],
        [55, "warning"],
        [110, "warning"],
        [35, "critical"],
        [140, "critical"],
    ] as const)("heart rate %i bpm is %s", (bpm, status) => {
        expect(assessHeartRate(bpm).status).toBe(status);
    });

    it("grades SpO2, temperature and blood pressure", () => {
        expect(assessSpo2(98).status).toBe("normal");
        expect(assessSpo2(92).status).toBe("warning");
        expect(assessSpo2(85).status).toBe("critical");
        expect(assessTemperature(36.8).status).toBe("normal");
        expect(assessTemperature(38.2)).toEqual({ status: "warning", label: "Fever" });
        expect(assessTemperature(39.5).status).toBe("critical");
        expect(assessBloodPressure(118, 76).status).toBe("normal");
        expect(assessBloodPressure(142, 88).status).toBe("warning");
        expect(assessBloodPressure(185, 100).status).toBe("critical");
    });

    it("reports the worst status across vitals", () => {
        expect(overallStatus(undefined)).toBeNull();
        expect(overallStatus({})).toBeNull();
        expect(overallStatus({ heartRate: 72, spo2: 98 })).toBe("normal");
        expect(overallStatus({ heartRate: 72, spo2: 92 })).toBe("warning");
        expect(overallStatus({ heartRate: 150, spo2: 92 })).toBe("critical");
    });

    it("ignores a blood pressure reading without both values", () => {
        expect(overallStatus({ systolic: 200 })).toBeNull();
    });

    it("computes BMI", () => {
        expect(bmi(180, 81)).toBe(25);
        expect(bmi(undefined, 70)).toBeNull();
    });
});
