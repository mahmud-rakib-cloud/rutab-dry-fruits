import { describe, expect, it } from "vitest";
import { loginSchema, normalizeBdPhone, profileSchema, registerSchema, resetSchema } from "./auth";

const good = { fullName: "রহিম উদ্দিন", email: " Rahim@Example.com ", phone: "01712345678", password: "abc12345", confirmPassword: "abc12345" };

describe("registerSchema", () => {
  it("accepts valid data and normalizes email and phone", () => {
    const r = registerSchema.parse(good);
    expect(r.email).toBe("rahim@example.com");
    expect(r.phone).toBe("+8801712345678");
  });
  it("allows empty phone", () => expect(registerSchema.parse({ ...good, phone: "" }).phone).toBe(""));
  it.each([
    ["short password", { password: "ab1", confirmPassword: "ab1" }, "password"],
    ["no digit", { password: "abcdefgh", confirmPassword: "abcdefgh" }, "password"],
    ["no letter", { password: "12345678", confirmPassword: "12345678" }, "password"],
    ["mismatch", { confirmPassword: "different1" }, "confirmPassword"],
    ["bad email", { email: "nope" }, "email"],
    ["bad phone", { phone: "12345" }, "phone"],
    ["short name", { fullName: "র" }, "fullName"],
  ])("rejects %s", (_n, patch, field) => {
    const r = registerSchema.safeParse({ ...good, ...patch });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues.some((i) => i.path[0] === field)).toBe(true);
  });
  it("ignores a client-supplied role field (never part of the schema)", () => {
    expect(registerSchema.parse({ ...good, role: "admin" })).not.toHaveProperty("role");
  });
});

describe("other schemas", () => {
  it("normalizes phone formats", () => {
    expect(normalizeBdPhone("+8801712345678")).toBe("+8801712345678");
    expect(normalizeBdPhone("8801712345678")).toBe("+8801712345678");
    expect(normalizeBdPhone("017 1234-5678")).toBe("+8801712345678");
    expect(normalizeBdPhone("01212345678")).toBeNull();
  });
  it("login requires both fields", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
  it("reset enforces strength and match", () => {
    expect(resetSchema.safeParse({ password: "abc12345", confirmPassword: "abc12345" }).success).toBe(true);
    expect(resetSchema.safeParse({ password: "abc12345", confirmPassword: "abc12346" }).success).toBe(false);
  });
  it("profile update validates name and phone", () => {
    expect(profileSchema.safeParse({ fullName: "Alice", phone: "" }).success).toBe(true);
    expect(profileSchema.safeParse({ fullName: "A", phone: "" }).success).toBe(false);
  });
});
