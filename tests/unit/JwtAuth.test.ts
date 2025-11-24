import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import jwt from "jsonwebtoken";
import { JwtAuth } from "../../src/infra/auth/JwtAuth";

describe("JwtAuth", () => {
  const testSecret = "test-secret";
  const otherSecret = "other-secret";

  beforeEach(() => {
    process.env.JWT_SECRET = testSecret;
  });

  test("verifyToken should verify valid token and return payload", () => {
    const payload = { sub: "user123", role: "admin" };
    const token = jwt.sign(payload, testSecret, { expiresIn: "1h" });

    const result = JwtAuth.verifyToken(token);
    expect(result.sub).toBe(payload.sub);
    expect(result.role).toBe(payload.role);
  });

  test("verifyToken should throw error for expired token", () => {
    const payload = {
      sub: "user123",
      iat: Math.floor(Date.now() / 1000) - 3600,
      exp: Math.floor(Date.now() / 1000) - 1800,
    };
    const token = jwt.sign(payload, testSecret);

    expect(() => JwtAuth.verifyToken(token)).toThrow("Token has expired");
  });

  test("verifyToken should throw error for invalid token", () => {
    const token = "invalid.token.value";
    expect(() => JwtAuth.verifyToken(token)).toThrow("Invalid token");
  });

  test("verifyToken should throw error for token with wrong signature", () => {
    const payload = { sub: "user123" };
    const token = jwt.sign(payload, otherSecret, { expiresIn: "1h" });

    expect(() => JwtAuth.verifyToken(token)).toThrow("Invalid token");
  });

  test("verifyToken should throw error for malformed token", () => {
    const token = "malformed.token";
    expect(() => JwtAuth.verifyToken(token)).toThrow("Invalid token");
  });

  test("extractUserIdFromAuthHeader should extract user ID from valid Bearer token", () => {
    const payload = { sub: "user123" };
    const token = jwt.sign(payload, testSecret, { expiresIn: "1h" });
    const authHeader = `Bearer ${token}`;

    const userId = JwtAuth.extractUserIdFromAuthHeader(authHeader);
    expect(userId).toBe(payload.sub);
  });

  test("extractUserIdFromAuthHeader should throw error for missing Authorization header", () => {
    expect(() => JwtAuth.extractUserIdFromAuthHeader("")).toThrow(
      "Missing Authorization header"
    );
  });

  test("extractUserIdFromAuthHeader should throw error for Authorization header without Bearer prefix", () => {
    expect(() => JwtAuth.extractUserIdFromAuthHeader("Token abc")).toThrow(
      "Invalid Authorization header format. Expected: 'Bearer <token>'"
    );
  });

  test("extractUserIdFromAuthHeader should throw error for Authorization header with only Bearer", () => {
    expect(() => JwtAuth.extractUserIdFromAuthHeader("Bearer")).toThrow(
      "Invalid Authorization header format. Expected: 'Bearer <token>'"
    );
  });

  test("extractUserIdFromAuthHeader should throw error for Authorization header with Bearer but no token after space", () => {
    expect(() => JwtAuth.extractUserIdFromAuthHeader("Bearer ")).toThrow(
      "Missing token in Authorization header"
    );
  });

  test("extractUserIdFromAuthHeader should throw error for expired Bearer token", () => {
    const payload = {
      sub: "user123",
      exp: Math.floor(Date.now() / 1000) - 60,
    };
    const token = jwt.sign(payload, testSecret);
    const authHeader = `Bearer ${token}`;

    expect(() => JwtAuth.extractUserIdFromAuthHeader(authHeader)).toThrow("Token has expired");
  });

  test("extractUserIdFromAuthHeader should throw error for Bearer token without sub claim", () => {
    const token = jwt.sign({ aud: "test-audience" }, testSecret, { expiresIn: "1h" });
    const authHeader = `Bearer ${token}`;

    expect(() => JwtAuth.extractUserIdFromAuthHeader(authHeader)).toThrow(
      "Token missing subject (sub) claim"
    );
  });

  test("extractUserIdFromAuthHeader should handle Bearer token with extra whitespace", () => {
    const payload = { sub: "user123", exp: Math.floor(Date.now() / 1000) + 3600 };
    const token = jwt.sign(payload, testSecret);
    const authHeader = `Bearer  ${token}`;

    const userId = JwtAuth.extractUserIdFromAuthHeader(authHeader);
    expect(userId).toBe(payload.sub);
  });

  test("integration tests should work end-to-end with valid token", () => {
    const payload = { sub: "user123", role: "user" };
    const token = jwt.sign(payload, testSecret, { expiresIn: "1h" });
    const authHeader = `Bearer ${token}`;

    const userId = JwtAuth.extractUserIdFromAuthHeader(authHeader);
    expect(userId).toBe(payload.sub);
  });

  afterEach(() => {
    delete process.env.JWT_SECRET;
  });
});
