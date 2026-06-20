import { validateEmail, validatePassword } from "@/lib/validation";

describe("validateEmail", () => {
  it("rejects empty email", () => {
    expect(validateEmail("")).toBe("Email is required");
  });

  it("rejects invalid format", () => {
    expect(validateEmail("not-an-email")).toBe("Enter a valid email address");
    expect(validateEmail("user@")).toBe("Enter a valid email address");
    expect(validateEmail("@domain.com")).toBe("Enter a valid email address");
  });

  it("accepts valid email", () => {
    expect(validateEmail("user@example.com")).toBeNull();
    expect(validateEmail("  user.name+tag@company.co  ")).toBeNull();
  });
});

describe("validatePassword", () => {
  it("requires minimum length", () => {
    expect(validatePassword("short")).toBe("Password must be at least 8 characters");
  });

  it("accepts valid password", () => {
    expect(validatePassword("password123")).toBeNull();
  });
});
