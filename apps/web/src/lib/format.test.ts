import dayjs from "dayjs";
import { describe, expect, it } from "vitest";
import { ageFromDob, initials } from "./format";

describe("format", () => {
    it("computes age in whole years", () => {
        expect(ageFromDob("1990-06-15", dayjs("2026-06-14"))).toBe(35);
        expect(ageFromDob("1990-06-15", dayjs("2026-06-15"))).toBe(36);
    });

    it("builds initials and skips titles", () => {
        expect(initials("Dr. Arjun Rao")).toBe("AR");
        expect(initials("Anita Singh")).toBe("AS");
        expect(initials("madonna")).toBe("M");
    });
});
