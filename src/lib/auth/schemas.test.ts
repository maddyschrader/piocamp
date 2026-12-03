import { describe, expect, it } from "vitest";
import { signUpSchema } from "./schemas";

describe("signUpSchema", () => {
  it("accepts a valid sign-up and normalizes the email", () => {
    const r = signUpSchema.safeParse({
      fullName: " Sam Rivera ",
      email: " Sam@Example.COM ",
      password: "a-long-password",
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBe("sam@example.com");
      expect(r.data.fullName).toBe("Sam Rivera");
    }
  });

  it("rejects short passwords and bad emails", () => {
    const r = signUpSchema.safeParse({ fullName: "Sam", email: "nope", password: "short" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const fields = r.error.issues.map((i) => i.path[0]);
      expect(fields).toContain("email");
      expect(fields).toContain("password");
    }
  });
});
