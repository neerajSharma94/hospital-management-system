import { describe, expect, it } from "vitest";
import { toCsv, toCsvCell } from "./csv";

describe("csv", () => {
    it("quotes values containing commas, quotes and newlines", () => {
        expect(toCsvCell('He said "hi", then left')).toBe('"He said ""hi"", then left"');
        expect(toCsvCell("line1\nline2")).toBe('"line1\nline2"');
    });

    it("leaves numbers alone and renders missing values as empty", () => {
        expect(toCsvCell(-5)).toBe("-5");
        expect(toCsvCell(undefined)).toBe("");
        expect(toCsvCell(null)).toBe("");
    });

    it("neutralizes spreadsheet formulas in text", () => {
        expect(toCsvCell('=HYPERLINK("x")')).toBe('"\'=HYPERLINK(""x"")"');
        expect(toCsvCell("+1 call me")).toBe("'+1 call me");
    });

    it("joins rows with CRLF", () => {
        expect(toCsv(["a", "b"], [[1, "x"]])).toBe("a,b\r\n1,x");
    });
});
