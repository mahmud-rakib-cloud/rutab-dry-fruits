import { describe, expect, it } from "vitest";
import { ipFromHeaders, rateLimit } from "./rate-limit";

describe("rateLimit", () => {
  it("blocks after the limit and recovers after the window", () => {
    const k = "t1";
    for (let i = 0; i < 3; i++) expect(rateLimit(k, 3, 1000, 1000 + i).ok).toBe(true);
    const blocked = rateLimit(k, 3, 1000, 1500);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
    expect(rateLimit(k, 3, 1000, 2500).ok).toBe(true);
  });
  it("keeps keys independent", () => {
    expect(rateLimit("a", 1, 1000, 0).ok).toBe(true);
    expect(rateLimit("b", 1, 1000, 0).ok).toBe(true);
    expect(rateLimit("a", 1, 1000, 1).ok).toBe(false);
  });
  it("reads the client ip from proxy headers", () => {
    const h = new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" });
    expect(ipFromHeaders(h)).toBe("1.2.3.4");
    expect(ipFromHeaders(new Headers())).toBe("unknown");
  });
});
