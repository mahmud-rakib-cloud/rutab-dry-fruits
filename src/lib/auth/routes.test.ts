import { describe, expect, it } from "vitest";
import { isAuthPage, isProtectedPath, safeNext } from "./routes";

describe("safeNext (open-redirect protection)", () => {
  it("allows same-site relative paths", () => {
    expect(safeNext("/dashboard/profile")).toBe("/dashboard/profile");
    expect(safeNext("/courses?x=1")).toBe("/courses?x=1");
  });
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "evil.com", "/ok\nSet-Cookie:x", ""])(
    "rejects %j",
    (v) => expect(safeNext(v)).toBe("/dashboard"),
  );
  it("uses the fallback for null/undefined", () => {
    expect(safeNext(null, "/x")).toBe("/x");
    expect(safeNext(undefined)).toBe("/dashboard");
  });
});

describe("route guards", () => {
  it("protects dashboard and admin trees only", () => {
    expect(isProtectedPath("/dashboard")).toBe(true);
    expect(isProtectedPath("/dashboard/profile")).toBe(true);
    expect(isProtectedPath("/admin")).toBe(true);
    expect(isProtectedPath("/admin/courses")).toBe(true);
    expect(isProtectedPath("/dashboardx")).toBe(false);
    expect(isProtectedPath("/administrator")).toBe(false);
    expect(isProtectedPath("/courses")).toBe(false);
    expect(isProtectedPath("/demo")).toBe(false);
  });
  it("redirects logged-in users away from login/register/forgot only", () => {
    expect(isAuthPage("/login")).toBe(true);
    expect(isAuthPage("/register")).toBe(true);
    expect(isAuthPage("/forgot-password")).toBe(true);
    expect(isAuthPage("/reset-password")).toBe(false);
  });
});
