// Test setup file - can be used for global test configuration
import { beforeAll, afterAll } from "bun:test";

// Global test setup
beforeAll(() => {
  // Set test environment variables
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-jwt-secret-for-testing";

  // Mock console methods to reduce noise in test output
  if (process.env.CI || process.env.CLAUDECODE) {
    global.console = {
      ...console,
      log: () => {}, // Suppress console.log in CI
      info: () => {}, // Suppress console.info in CI
    };
  }
});

afterAll(() => {
  // Cleanup after all tests
  delete process.env.NODE_ENV;
  delete process.env.JWT_SECRET;
});