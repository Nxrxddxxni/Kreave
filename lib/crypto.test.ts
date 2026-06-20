// @vitest-environment node
import { describe, it, expect, beforeAll } from "vitest";
import { randomBytes } from "node:crypto";

let encrypt: typeof import("./crypto").encrypt;
let decrypt: typeof import("./crypto").decrypt;

beforeAll(async () => {
  process.env.TOKEN_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  const mod = await import("./crypto");
  encrypt = mod.encrypt;
  decrypt = mod.decrypt;
});

describe("crypto", () => {
  it("round-trips a token", () => {
    const token = "ya29.a0AfH6SMexample-access-token";
    const cipher = encrypt(token);
    expect(cipher).not.toContain(token);
    expect(cipher.split(":")).toHaveLength(3);
    expect(decrypt(cipher)).toBe(token);
  });

  it("produces a different ciphertext each time (random IV)", () => {
    const a = encrypt("same");
    const b = encrypt("same");
    expect(a).not.toBe(b);
    expect(decrypt(a)).toBe("same");
    expect(decrypt(b)).toBe("same");
  });

  it("rejects tampered ciphertext", () => {
    const cipher = encrypt("secret");
    const [iv, tag] = cipher.split(":");
    const tampered = [iv, tag, Buffer.from("zzzz").toString("base64")].join(
      ":",
    );
    expect(() => decrypt(tampered)).toThrow();
  });
});
