import { describe, expect, it } from "vitest";
import { buildTicks } from "./chartTicks";

const at = (iso: string) => new Date(iso);

describe("buildTicks", () => {
    it("uses one tick per day for multi-day ranges, never repeating a date", () => {
        const { ticks, format } = buildTicks([at("2026-12-20T06:00:00"), at("2026-12-26T18:00:00")]);
        expect(format).toBe("D MMM");
        expect(ticks.map((t) => t.getDate())).toEqual([21, 22, 23, 24, 25, 26]);
    });

    it("thins out ticks for long ranges", () => {
        const { ticks } = buildTicks([at("2026-10-01T00:00:00"), at("2026-12-29T00:00:00")]);
        expect(ticks.length).toBeLessThanOrEqual(9);
    });

    it("uses hourly ticks for short ranges", () => {
        const { ticks, format } = buildTicks([at("2026-12-29T01:00:00Z"), at("2026-12-29T23:00:00Z")]);
        expect(format).toBe("h A");
        expect(ticks.length).toBeGreaterThan(2);
    });
});
