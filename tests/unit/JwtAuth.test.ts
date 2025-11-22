import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import jwt from "jsonwebtoken";
import { JwtAuth } from "../../src/infra/auth/JwtAuth";

describe("JwtAuth", () => {
  const testSecret = "test-secret-key";
  const testUserId = "550e8400-e29b-41d4-a716-446655440000";

  beforeEach(() => {
    // Override the app config for testing
    process.env.JWT_SECRET = testSecret;
  });

  afterEach(() => {
    // Clean up environment
    delete process.env.JWT_SECRET;
  });

  describe("verifyToken", () => {
    test("should verify valid token and return payload", () => {
      // Arrange
      const payload = { sub: testUserId, iat: Math.floor(Date.now() / 1000) };
      const token = jwt.sign(payload, testSecret);

      // Act
      const result = JwtAuth.verifyToken(token);

      // Assert
      expect(result).toBeDefined();
      expect(result.sub).toBe(testUserId);
      expect(result.iat).toBe(payload.iat);
    });

    test("should throw error for expired token", () => {
      // Arrange
      const expiredPayload = {
        sub: testUserId,
        iat: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
        exp: Math.floor(Date.now() / 1000) - 1800, // Expired 30 minutes ago
      };
      const expiredToken = jwt.sign(expiredPayload, testSecret);

      // Act & Assert
      expect(() => JwtAuth.verifyToken(expiredToken)).toThrow("Token has expired");
    });

    test("should throw error for invalid token", () => {
      // Arrange
      const invalidToken = "invalid.token.format";

      // Act & Assert
      expect(() => JwtAuth.verifyToken(invalidToken)).toThrow("Invalid token");
    });

    test("should throw error for token with wrong signature", () => {
      // Arrange
      const payload = { sub: testUserId };
      const token = jwt.sign(payload, "wrong-secret");

      // Act & Assert
      expect(() => JwtAuth.verifyToken(token)).toThrow("Invalid token");
    });

    test("should throw error for malformed token", () => {
      // Arrange
      const malformedToken = "not.a.valid.jwt";

      // Act & Assert
      expect(() => JwtAuth.verifyToken(malformedToken)).toThrow("Invalid token");
    });
  });

  describe("extractUserIdFromAuthHeader", () => {
    test("should extract user ID from valid Bearer token", () => {
      // Arrange
      const payload = { sub: testUserId };
      const token = jwt.sign(payload, testSecret);
      const authHeader = `Bearer ${token}`;

      // Act
      const result = JwtAuth.extractUserIdFromAuthHeader(authHeader);

      // Assert
      expect(result).toBe(testUserId);
    });

    test("should throw error for missing Authorization header", () => {
      // Act & Assert
      expect(() => JwtAuth.extractUserIdFromAuthHeader("")).toThrow(
        "Missing Authorization header"
      );
      expect(() => JwtAuth.extractUserIdFromAuthHeader(null as any)).toThrow(
        "Missing Authorization header"
      );
      expect(() => JwtAuth.extractUserIdFromAuthHeader(undefined as any)).toThrow(
        "Missing Authorization header"
      );
    });

    test("should throw error for Authorization header without Bearer prefix", () => {
      // Arrange
      const token = jwt.sign({ sub: testUserId }, testSecret);
      const authHeader = `Basic ${token}`;

      // Act & Assert
      expect(() => JwtAuth.extractUserIdFromAuthHeader(authHeader)).toThrow(
        "Invalid Authorization header format. Expected: 'Bearer <token>'"
      );
    });

    test("should throw error for Authorization header with only Bearer", () => {
      // Arrange
      const authHeader = "Bearer";

      // Act & Assert
      expect(() => JwtAuth.extractUserIdFromAuthHeader(authHeader)).toThrow(
        "Invalid Authorization header format. Expected: 'Bearer <token>'"
      );
    });

    test("should throw error for Authorization header with Bearer but no token after space", () => {
      // Arrange
      const authHeader = "Bearer ";

      // Act & Assert
      expect(() => JwtAuth.extractUserIdFromAuthHeader(authHeader)).toThrow(
        "Missing token in Authorization header"
      );
    });

    test("should throw error for expired Bearer token", () => {
      // Arrange
      const expiredPayload = {
        sub: testUserId,
        exp: Math.floor(Date.now() / 1000) - 60, // Expired 1 minute ago
      };
      const expiredToken = jwt.sign(expiredPayload, testSecret);
      const authHeader = `Bearer ${expiredToken}`;

      // Act & Assert
      expect(() => JwtAuth.extractUserIdFromAuthHeader(authHeader)).toThrow(
        "Token has expired"
      );
    });

    test("should throw error for Bearer token without sub claim", () => {
      // Arrange
      const payload = { aud: "test-audience" }; // No 'sub' claim
      const token = jwt.sign(payload, testSecret);
      const authHeader = `Bearer ${token}`;

      // Act & Assert
      expect(() => JwtAuth.extractUserIdFromAuthHeader(authHeader)).toThrow(
        "Token missing subject (sub) claim"
      );
    });

    test("should handle Bearer token with extra whitespace", () => {
      // Arrange
      const payload = { sub: testUserId };
      const token = jwt.sign(payload, testSecret);
      const authHeader = `Bearer  ${token}`; // Extra space after Bearer

      // Act & Assert - This should still work because we slice after "Bearer " and trim whitespace
      const result = JwtAuth.extractUserIdFromAuthHeader(authHeader);
      expect(result).toBe(testUserId);
    });
  });

  describe("integration tests", () => {
    test("should work end-to-end with valid token", () => {
      // Arrange
      const payload = {
        sub: testUserId,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600, // Expires in 1 hour
      };
      const token = jwt.sign(payload, testSecret);
      const authHeader = `Bearer ${token}`;

      // Act
      const extractedUserId = JwtAuth.extractUserIdFromAuthHeader(authHeader);

      // Assert
      expect(extractedUserId).toBe(testUserId);
    });
  });
});