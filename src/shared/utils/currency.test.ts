import {
  formatNumberWithCommas,
  formatVnd,
  formatVndInWords,
  getAmountSuggestions,
  parseRawNumber,
} from "./currency";

describe("currency utilities", () => {
  describe("formatVnd", () => {
    it("formats amounts in VND", () => {
      expect(formatVnd(0)).toMatch(/0.*đ/);
      expect(formatVnd(1200000)).toMatch(/1.*200.*000.*đ/);
    });

    it("handles null or undefined gracefully", () => {
      expect(formatVnd(null)).toBe("0đ");
      expect(formatVnd(undefined)).toBe("0đ");
    });
  });

  describe("formatNumberWithCommas", () => {
    it("formats plain numeric strings with commas every 3 digits", () => {
      expect(formatNumberWithCommas("1000")).toBe("1,000");
      expect(formatNumberWithCommas("1200000")).toBe("1,200,000");
      expect(formatNumberWithCommas("50000")).toBe("50,000");
      expect(formatNumberWithCommas("123")).toBe("123");
    });

    it("handles numbers as input", () => {
      expect(formatNumberWithCommas(1500000)).toBe("1,500,000");
    });

    it("strips non-digits when formatting", () => {
      expect(formatNumberWithCommas("1,200,000")).toBe("1,200,000");
      expect(formatNumberWithCommas("abc1200xyz")).toBe("1,200");
    });

    it("handles leading zeros and empty inputs", () => {
      expect(formatNumberWithCommas("")).toBe("");
      expect(formatNumberWithCommas(null)).toBe("");
      expect(formatNumberWithCommas(undefined)).toBe("");
      expect(formatNumberWithCommas("0")).toBe("0");
      expect(formatNumberWithCommas("0500")).toBe("500");
    });
  });

  describe("parseRawNumber", () => {
    it("parses comma-formatted strings back to numbers", () => {
      expect(parseRawNumber("1,200,000")).toBe(1200000);
      expect(parseRawNumber("50,000")).toBe(50000);
      expect(parseRawNumber("0")).toBe(0);
      expect(parseRawNumber("")).toBe(0);
      expect(parseRawNumber(null)).toBe(0);
      expect(parseRawNumber(undefined)).toBe(0);
    });
  });

  describe("getAmountSuggestions", () => {
    it("returns default presets when amount is empty, zero, negative, or NaN", () => {
      expect(getAmountSuggestions(0)).toEqual([500_000, 1_000_000, 2_000_000]);
      expect(getAmountSuggestions(-100)).toEqual([500_000, 1_000_000, 2_000_000]);
      expect(getAmountSuggestions(Number.NaN)).toEqual([500_000, 1_000_000, 2_000_000]);
    });

    it("returns multiples of 10 within [min, max] for single and multi-digit inputs", () => {
      expect(getAmountSuggestions(3)).toEqual([30_000, 300_000, 3_000_000]);
      expect(getAmountSuggestions(25)).toEqual([25_000, 250_000, 2_500_000]);
      expect(getAmountSuggestions(3_000)).toEqual([30_000, 300_000, 3_000_000]);
    });

    it("caps suggestions at max and returns empty when no multiple fits", () => {
      expect(getAmountSuggestions(150_000)).toEqual([1_500_000, 15_000_000]);
      expect(getAmountSuggestions(5_000_000)).toEqual([50_000_000]);
      expect(getAmountSuggestions(20_000_000)).toEqual([]);
    });

    it("respects custom min, max, presets, and limit options", () => {
      expect(
        getAmountSuggestions(0, {
          presets: [5_000, 100_000, 500_000, 1_000_000],
          min: 50_000,
          max: 600_000,
          limit: 2,
        }),
      ).toEqual([100_000, 500_000]);

      expect(
        getAmountSuggestions(2, {
          min: 1_000,
          max: 500_000,
          limit: 2,
        }),
      ).toEqual([2_000, 20_000]);
    });
  });

  describe("formatVndInWords", () => {
    it("reads common VND amounts in Vietnamese", () => {
      expect(formatVndInWords(3_000)).toBe("Ba nghìn Việt Nam Đồng");
      expect(formatVndInWords(500_000)).toBe("Năm trăm nghìn Việt Nam Đồng");
      expect(formatVndInWords(1_500_000)).toBe("Một triệu năm trăm nghìn Việt Nam Đồng");
      expect(formatVndInWords(2_000_000)).toBe("Hai triệu Việt Nam Đồng");
      expect(formatVndInWords(105_000)).toBe("Một trăm lẻ năm nghìn Việt Nam Đồng");
    });

    it("returns empty string for zero, negative, or NaN", () => {
      expect(formatVndInWords(0)).toBe("");
      expect(formatVndInWords(-500)).toBe("");
      expect(formatVndInWords(Number.NaN)).toBe("");
    });
  });
});
