import {
  composeIsoDate,
  daysInMonth,
  getMinBirthYear,
  getTodayIso,
  parseIsoDate,
  validateDateOfBirth,
} from "@/lib/dateOfBirth";

describe("dateOfBirth helpers", () => {
  it("rejects future dates", () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const iso = composeIsoDate(
      String(tomorrow.getFullYear()),
      String(tomorrow.getMonth() + 1).padStart(2, "0"),
      String(tomorrow.getDate()).padStart(2, "0"),
    );

    expect(validateDateOfBirth(iso)).toBe("Date of birth cannot be in the future");
  });

  it("accepts today", () => {
    expect(validateDateOfBirth(getTodayIso())).toBeNull();
  });

  it("rejects invalid day for month", () => {
    expect(validateDateOfBirth("2024-02-31")).toBe("Enter a valid day for the selected month");
  });

  it("parses and composes iso dates", () => {
    expect(parseIsoDate("1995-06-15")).toEqual({ year: "1995", month: "06", day: "15" });
    expect(composeIsoDate("1995", "6", "5")).toBe("1995-06-05");
  });

  it("calculates leap year days", () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2023, 2)).toBe(28);
  });

  it("uses a 120-year minimum birth year", () => {
    expect(getMinBirthYear()).toBe(new Date().getFullYear() - 120);
  });
});
