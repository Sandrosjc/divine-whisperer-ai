import { describe, expect, it } from "vitest";
import { canResumeAccount } from "@/lib/account-entry";

describe("Saved account entry", () => {
  it("does not resume when validation returned no user", () => {
    expect(canResumeAccount(null)).toBe(false);
  });
  it("keeps anonymous visitors in public chat", () => {
    expect(canResumeAccount({ id: "guest-1", is_anonymous: true })).toBe(false);
  });
  it("resumes a validated registered account", () => {
    expect(canResumeAccount({ id: "member-1", is_anonymous: false })).toBe(true);
  });
});